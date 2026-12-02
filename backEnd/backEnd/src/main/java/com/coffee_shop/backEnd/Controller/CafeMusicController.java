package com.coffee_shop.backEnd.Controller;

import java.security.Principal;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.coffee_shop.backEnd.DTO.CafeMusicStateDTO;
import com.coffee_shop.backEnd.Service.CafeMusicService;

import lombok.AccessLevel;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
public class CafeMusicController {

    static final String TOPIC_CAFE_MUSIC = "/topic/cafe-music";
    static final String USER_QUEUE_ERRORS = "/queue/errors";

    CafeMusicService cafeMusicService;
    SimpMessagingTemplate messagingTemplate;

    @GetMapping("/api/cafe/music")
    public ResponseEntity<CafeMusicStateDTO> getInitialMusicState() {
        return ResponseEntity.ok(cafeMusicService.getMusicState());
    }

    @MessageMapping("/music.order")
    public void orderMusic(@Payload OrderMusicPayload payload, Principal principal) {
        if (principal == null || payload == null || payload.getVideoId() == null || payload.getVideoId().isBlank()) {
            return;
        }
        CafeMusicStateDTO state = cafeMusicService.orderSong(
                payload.getVideoId(),
                payload.getTitle(),
                principal.getName());
        messagingTemplate.convertAndSend(TOPIC_CAFE_MUSIC, state);
    }

    @MessageMapping("/music.next")
    public void nextMusic(@Payload NextMusicPayload payload) {
        if (payload == null || payload.getFinishedSongId() == null) {
            return;
        }
        if (cafeMusicService.handleSongEnded(payload.getFinishedSongId())) {
            messagingTemplate.convertAndSend(TOPIC_CAFE_MUSIC, cafeMusicService.getMusicState());
        }
    }

    @MessageMapping("/music.skip")
    public void skipMusic(@Payload SkipMusicPayload payload, Principal principal) {
        if (principal == null) {
            return;
        }
        String songId = payload != null ? payload.getSongId() : null;
        if (cafeMusicService.skipSong(songId, principal.getName())) {
            messagingTemplate.convertAndSend(TOPIC_CAFE_MUSIC, cafeMusicService.getMusicState());
        } else {
            messagingTemplate.convertAndSendToUser(
                    principal.getName(),
                    USER_QUEUE_ERRORS,
                    Map.of("message", "Hiện không phải bài bạn order nên không được qua bài"));
        }
    }

    @Data
    public static class OrderMusicPayload {
        private String videoId;
        private String title;
    }

    @Data
    public static class NextMusicPayload {
        private String finishedSongId;
    }

    @Data
    public static class SkipMusicPayload {
        private String songId;
    }
}
