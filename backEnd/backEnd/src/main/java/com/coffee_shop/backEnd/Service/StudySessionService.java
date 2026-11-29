package com.coffee_shop.backEnd.Service;

import com.coffee_shop.backEnd.DTO.SessionRequest;
import com.coffee_shop.backEnd.DTO.SessionResponse;
import com.coffee_shop.backEnd.DTO.SessionStatsResponse;

public interface StudySessionService {
    SessionResponse createSession(SessionRequest request);

    SessionStatsResponse getSessionStats();
}
