package com.coffee_shop.backEnd.Service.ImService;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.coffee_shop.backEnd.DTO.SessionRequest;
import com.coffee_shop.backEnd.DTO.SessionResponse;
import com.coffee_shop.backEnd.DTO.SessionStatsResponse;
import com.coffee_shop.backEnd.Entity.StudySession;
import com.coffee_shop.backEnd.Entity.User;
import com.coffee_shop.backEnd.Repository.StudySessionRepository;
import com.coffee_shop.backEnd.Repository.UserRepository;
import com.coffee_shop.backEnd.Service.StudySessionService;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@AllArgsConstructor
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
public class ImStudySessionService implements StudySessionService {

    StudySessionRepository studySessionRepository;
    UserRepository userRepository;

    @Override
    @Transactional
    public SessionResponse createSession(SessionRequest request) {
        User currentUser = getCurrentUser();

        StudySession session = StudySession.builder()
                .user(currentUser)
                .durationMinutes(request.getDurationMinutes())
                .completedAt(LocalDateTime.now())
                .build();

        StudySession savedSession = studySessionRepository.save(session);
        return toResponse(savedSession);
    }

    @Override
    @Transactional(readOnly = true)
    public SessionStatsResponse getSessionStats() {
        User currentUser = getCurrentUser();
        Long userId = currentUser.getId();

        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = startOfDay.plusDays(1);

        Long totalMinutes = studySessionRepository.sumTotalMinutesByUserId(userId);
        Long todayMinutes = studySessionRepository.sumTodayMinutesByUserId(userId, startOfDay, endOfDay);
        long totalSessions = studySessionRepository.countByUserId(userId);

        return SessionStatsResponse.builder()
                .totalMinutes(totalMinutes != null ? totalMinutes : 0L)
                .todayMinutes(todayMinutes != null ? todayMinutes : 0L)
                .totalSessions(totalSessions)
                .build();
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Người dùng chưa được xác thực!");
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof User userPrincipal) {
            return userPrincipal;
        }

        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Không tìm thấy người dùng!"));
    }

    private SessionResponse toResponse(StudySession session) {
        return SessionResponse.builder()
                .id(session.getId())
                .durationMinutes(session.getDurationMinutes())
                .completedAt(session.getCompletedAt())
                .build();
    }
}
