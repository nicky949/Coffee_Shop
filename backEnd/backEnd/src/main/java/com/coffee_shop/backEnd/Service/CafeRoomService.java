package com.coffee_shop.backEnd.Service;

import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.coffee_shop.backEnd.DTO.SeatOccupantDTO;
import com.coffee_shop.backEnd.Entity.User;
import com.coffee_shop.backEnd.Repository.UserRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
public class CafeRoomService {

    static final int MIN_SEAT_ID = 1;
    static final int MAX_SEAT_ID = 14;
    static final Set<String> VALID_STATUSES = Set.of("IDLE", "FOCUSING", "BREAK");

    UserRepository userRepository;
    ConcurrentHashMap<Integer, SeatOccupantDTO> seats = new ConcurrentHashMap<>();

    public synchronized void selectSeat(Integer seatId, String username) {
        if (seatId == null || seatId < MIN_SEAT_ID || seatId > MAX_SEAT_ID || username == null) {
            return;
        }

        SeatOccupantDTO existingAtTarget = seats.get(seatId);
        if (existingAtTarget != null) {
            if (existingAtTarget.getUsername().equals(username)) {
                // Bấm lại đúng ghế đang ngồi -> đứng dậy
                seats.remove(seatId);
            }
            // Ghế đã có người khác ngồi -> không cho ngồi đè
            return;
        }

        String currentStatus = "IDLE";
        Iterator<Map.Entry<Integer, SeatOccupantDTO>> iterator = seats.entrySet().iterator();
        while (iterator.hasNext()) {
            Map.Entry<Integer, SeatOccupantDTO> entry = iterator.next();
            if (entry.getValue().getUsername().equals(username)) {
                currentStatus = entry.getValue().getStatus();
                iterator.remove();
            }
        }

        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) {
            return;
        }

        SeatOccupantDTO occupant = SeatOccupantDTO.builder()
                .seatId(seatId)
                .userId(user.getId())
                .username(user.getUsername())
                .displayName(user.getDisplayName())
                .avatarId(user.getAvatarId())
                .status(currentStatus)
                .build();

        seats.put(seatId, occupant);
    }

    public synchronized void updateStatus(String username, String status) {
        if (username == null) {
            return;
        }

        String normalizedStatus = (status != null && VALID_STATUSES.contains(status.toUpperCase()))
                ? status.toUpperCase()
                : "IDLE";

        for (SeatOccupantDTO occupant : seats.values()) {
            if (occupant.getUsername().equals(username)) {
                occupant.setStatus(normalizedStatus);
                break;
            }
        }
    }

    public synchronized boolean removeUser(String username) {
        if (username == null) {
            return false;
        }

        boolean removed = false;
        Iterator<Map.Entry<Integer, SeatOccupantDTO>> iterator = seats.entrySet().iterator();
        while (iterator.hasNext()) {
            Map.Entry<Integer, SeatOccupantDTO> entry = iterator.next();
            if (entry.getValue().getUsername().equals(username)) {
                iterator.remove();
                removed = true;
            }
        }
        return removed;
    }

    public Map<Integer, SeatOccupantDTO> getAllSeats() {
        return new HashMap<>(seats);
    }
}
