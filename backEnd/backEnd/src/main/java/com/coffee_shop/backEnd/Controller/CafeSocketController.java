package com.coffee_shop.backEnd.Controller;

import java.security.Principal;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

import org.springframework.context.event.EventListener;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import com.coffee_shop.backEnd.DTO.SeatOccupantDTO;
import com.coffee_shop.backEnd.Entity.User;
import com.coffee_shop.backEnd.Service.CafeRoomService;

import jakarta.annotation.PreDestroy;
import lombok.AccessLevel;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
public class CafeSocketController {

    static final String TOPIC_CAFE_SEATS = "/topic/cafe-seats";
    static final long DISCONNECT_GRACE_SECONDS = 8L;

    CafeRoomService cafeRoomService;
    SimpMessagingTemplate messagingTemplate;

    ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();
    ConcurrentHashMap<String, String> activeSessions = new ConcurrentHashMap<>();
    ConcurrentHashMap<String, ScheduledFuture<?>> pendingRemovals = new ConcurrentHashMap<>();

    @PreDestroy
    public void shutdownScheduler() {
        scheduler.shutdownNow();
    }

    private void cancelPendingRemoval(String username) {
        if (username == null) {
            return;
        }
        ScheduledFuture<?> existing = pendingRemovals.remove(username);
        if (existing != null) {
            existing.cancel(false);
        }
    }

    @GetMapping("/api/cafe/seats")
    public ResponseEntity<Map<Integer, SeatOccupantDTO>> getInitialSeats(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof User user) {
            cancelPendingRemoval(user.getUsername());
        }
        return ResponseEntity.ok(cafeRoomService.getAllSeats());
    }

    @MessageMapping("/cafe.selectSeat")
    public void selectSeat(@Payload SelectSeatPayload payload, Principal principal) {
        if (principal == null || payload == null) {
            return;
        }
        cancelPendingRemoval(principal.getName());
        cafeRoomService.selectSeat(payload.getSeatId(), principal.getName());
        messagingTemplate.convertAndSend(TOPIC_CAFE_SEATS, cafeRoomService.getAllSeats());
    }

    @MessageMapping("/cafe.updateStatus")
    public void updateStatus(@Payload UpdateStatusPayload payload, Principal principal) {
        if (principal == null || payload == null) {
            return;
        }
        cancelPendingRemoval(principal.getName());
        cafeRoomService.updateStatus(principal.getName(), payload.getStatus());
        messagingTemplate.convertAndSend(TOPIC_CAFE_SEATS, cafeRoomService.getAllSeats());
    }

    @EventListener
    public void handleSessionConnected(SessionConnectedEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        Principal principal = headerAccessor.getUser();
        String sessionId = headerAccessor.getSessionId();

        if (principal != null && sessionId != null) {
            String username = principal.getName();
            activeSessions.put(username, sessionId);
            cancelPendingRemoval(username);
        }
    }

    @EventListener
    public void handleSessionDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        Principal principal = headerAccessor.getUser();
        String disconnectedSessionId = headerAccessor.getSessionId();

        if (principal == null || disconnectedSessionId == null) {
            return;
        }

        String username = principal.getName();
        String currentSessionId = activeSessions.get(username);

        // Nếu tab mới (F5) đã kết nối với sessionId mới thì bỏ qua sự kiện ngắt kết nối của tab cũ
        if (currentSessionId != null && !currentSessionId.equals(disconnectedSessionId)) {
            return;
        }

        cancelPendingRemoval(username);

        ScheduledFuture<?> future = scheduler.schedule(() -> {
            pendingRemovals.remove(username);

            // Kiểm tra lại lần cuối trước khi xóa: nếu user chưa mở session mới thì mới xóa ghế
            String latestSessionId = activeSessions.get(username);
            if (latestSessionId != null && !latestSessionId.equals(disconnectedSessionId)) {
                return;
            }

            activeSessions.remove(username, disconnectedSessionId);
            if (cafeRoomService.removeUser(username)) {
                messagingTemplate.convertAndSend(TOPIC_CAFE_SEATS, cafeRoomService.getAllSeats());
            }
        }, DISCONNECT_GRACE_SECONDS, TimeUnit.SECONDS);

        pendingRemovals.put(username, future);
    }

    @Data
    public static class SelectSeatPayload {
        private Integer seatId;
    }

    @Data
    public static class UpdateStatusPayload {
        private String status;
    }
}
