package com.coffee_shop.backEnd.Service;

import java.util.ArrayList;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedQueue;

import org.springframework.stereotype.Service;

import com.coffee_shop.backEnd.DTO.CafeMusicStateDTO;
import com.coffee_shop.backEnd.DTO.SongItemDTO;
import com.coffee_shop.backEnd.Entity.User;
import com.coffee_shop.backEnd.Repository.UserRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CafeMusicService {

    final UserRepository userRepository;
    final ConcurrentLinkedQueue<SongItemDTO> queue = new ConcurrentLinkedQueue<>();
    SongItemDTO currentSong;

    public synchronized CafeMusicStateDTO orderSong(String videoId, String title, String username) {
        if (videoId == null || videoId.isBlank() || username == null) {
            return getMusicState();
        }

        String cleanVideoId = videoId.trim();
        String cleanTitle = (title != null && !title.isBlank())
                ? title.trim()
                : "YouTube Track (" + cleanVideoId + ")";

        User user = userRepository.findByUsername(username).orElse(null);
        String displayName = (user != null && user.getDisplayName() != null)
                ? user.getDisplayName()
                : username;

        SongItemDTO song = SongItemDTO.builder()
                .songId(UUID.randomUUID().toString())
                .videoId(cleanVideoId)
                .title(cleanTitle)
                .orderedBy(displayName)
                .orderedByUsername(username)
                .build();

        if (currentSong == null) {
            song.setStartedAt(System.currentTimeMillis());
            currentSong = song;
        } else {
            queue.offer(song);
        }

        return getMusicState();
    }

    public synchronized boolean handleSongEnded(String finishedSongId) {
        if (currentSong == null || finishedSongId == null || !currentSong.getSongId().equals(finishedSongId)) {
            return false;
        }
        promoteNextSong();
        return true;
    }

    public synchronized boolean skipSong(String songId, String username) {
        if (currentSong == null || username == null) {
            return false;
        }
        if (songId != null && !songId.isBlank() && !currentSong.getSongId().equals(songId)) {
            return false;
        }
        if (!username.equals(currentSong.getOrderedByUsername())) {
            return false;
        }
        promoteNextSong();
        return true;
    }

    private void promoteNextSong() {
        SongItemDTO next = queue.poll();
        if (next != null) {
            next.setStartedAt(System.currentTimeMillis());
        }
        currentSong = next;
    }

    public synchronized CafeMusicStateDTO getMusicState() {
        return CafeMusicStateDTO.builder()
                .currentSong(currentSong)
                .queue(new ArrayList<>(queue))
                .build();
    }
}
