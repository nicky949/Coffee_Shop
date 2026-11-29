package com.coffee_shop.backEnd.Controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.coffee_shop.backEnd.DTO.SessionRequest;
import com.coffee_shop.backEnd.DTO.SessionResponse;
import com.coffee_shop.backEnd.DTO.SessionStatsResponse;
import com.coffee_shop.backEnd.Exception.GlobalExceptionHandler;
import com.coffee_shop.backEnd.Service.StudySessionService;

@ExtendWith(MockitoExtension.class)
class StudySessionControllerTest {

    @Mock
    private StudySessionService studySessionService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        StudySessionController controller = new StudySessionController(studySessionService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void createSession_returns201_whenValid() throws Exception {
        SessionResponse created = SessionResponse.builder()
                .id(1L)
                .durationMinutes(25)
                .completedAt(LocalDateTime.now())
                .build();
        when(studySessionService.createSession(any(SessionRequest.class))).thenReturn(created);

        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"durationMinutes\":25}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.durationMinutes").value(25))
                .andExpect(jsonPath("$.completedAt").exists());
    }

    @Test
    void createSession_returns400_whenDurationIsNull() throws Exception {
        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.durationMinutes").exists());
    }

    @Test
    void createSession_returns400_whenDurationIsLessThanOne() throws Exception {
        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"durationMinutes\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.durationMinutes").exists());
    }

    @Test
    void getSessionStats_returns200() throws Exception {
        SessionStatsResponse stats = SessionStatsResponse.builder()
                .totalMinutes(125L)
                .todayMinutes(50L)
                .totalSessions(5L)
                .build();
        when(studySessionService.getSessionStats()).thenReturn(stats);

        mockMvc.perform(get("/api/sessions/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMinutes").value(125))
                .andExpect(jsonPath("$.todayMinutes").value(50))
                .andExpect(jsonPath("$.totalSessions").value(5));
    }
}
