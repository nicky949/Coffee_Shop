package com.coffee_shop.backEnd.Service.ImService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import com.coffee_shop.backEnd.DTO.SessionRequest;
import com.coffee_shop.backEnd.DTO.SessionResponse;
import com.coffee_shop.backEnd.DTO.SessionStatsResponse;
import com.coffee_shop.backEnd.Entity.StudySession;
import com.coffee_shop.backEnd.Entity.User;
import com.coffee_shop.backEnd.Repository.StudySessionRepository;
import com.coffee_shop.backEnd.Repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class ImStudySessionServiceTest {

    @Mock
    private StudySessionRepository studySessionRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ImStudySessionService imStudySessionService;

    private User currentUser;

    @BeforeEach
    void setUp() {
        currentUser = User.builder()
                .id(1L)
                .username("alice")
                .password("secret")
                .displayName("Alice")
                .build();

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("alice", null, List.of()));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createSession_savesAndReturnsSessionResponse() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(studySessionRepository.save(any(StudySession.class))).thenAnswer(invocation -> {
            StudySession saved = invocation.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        SessionRequest request = SessionRequest.builder().durationMinutes(25).build();
        SessionResponse response = imStudySessionService.createSession(request);

        assertEquals(10L, response.getId());
        assertEquals(25, response.getDurationMinutes());
        assertNotNull(response.getCompletedAt());
        verify(studySessionRepository).save(any(StudySession.class));
    }

    @Test
    void getSessionStats_returnsAggregatedStats() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(studySessionRepository.sumTotalMinutesByUserId(1L)).thenReturn(150L);
        when(studySessionRepository.sumTodayMinutesByUserId(eq(1L), any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(50L);
        when(studySessionRepository.countByUserId(1L)).thenReturn(6L);

        SessionStatsResponse stats = imStudySessionService.getSessionStats();

        assertEquals(150L, stats.getTotalMinutes());
        assertEquals(50L, stats.getTodayMinutes());
        assertEquals(6L, stats.getTotalSessions());
    }

    @Test
    void getSessionStats_defaultsToZeroWhenNullReturned() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(currentUser));
        when(studySessionRepository.sumTotalMinutesByUserId(1L)).thenReturn(null);
        when(studySessionRepository.sumTodayMinutesByUserId(eq(1L), any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(null);
        when(studySessionRepository.countByUserId(1L)).thenReturn(0L);

        SessionStatsResponse stats = imStudySessionService.getSessionStats();

        assertEquals(0L, stats.getTotalMinutes());
        assertEquals(0L, stats.getTodayMinutes());
        assertEquals(0L, stats.getTotalSessions());
    }

    @Test
    void createSession_throwsUnauthorized_whenNotAuthenticated() {
        SecurityContextHolder.clearContext();

        SessionRequest request = SessionRequest.builder().durationMinutes(25).build();
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> imStudySessionService.createSession(request));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
    }
}
