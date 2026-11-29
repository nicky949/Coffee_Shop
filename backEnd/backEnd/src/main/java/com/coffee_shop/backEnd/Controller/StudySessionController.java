package com.coffee_shop.backEnd.Controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.coffee_shop.backEnd.DTO.SessionRequest;
import com.coffee_shop.backEnd.DTO.SessionResponse;
import com.coffee_shop.backEnd.DTO.SessionStatsResponse;
import com.coffee_shop.backEnd.Service.StudySessionService;

import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@AllArgsConstructor
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
@RequestMapping("/api/sessions")
public class StudySessionController {

    StudySessionService studySessionService;

    @PostMapping
    public ResponseEntity<SessionResponse> createSession(@Valid @RequestBody SessionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(studySessionService.createSession(request));
    }

    @GetMapping("/stats")
    public ResponseEntity<SessionStatsResponse> getSessionStats() {
        return ResponseEntity.ok(studySessionService.getSessionStats());
    }
}
