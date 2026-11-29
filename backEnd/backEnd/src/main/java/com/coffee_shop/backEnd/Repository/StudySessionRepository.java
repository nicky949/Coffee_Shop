package com.coffee_shop.backEnd.Repository;

import java.time.LocalDateTime;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.coffee_shop.backEnd.Entity.StudySession;

public interface StudySessionRepository extends JpaRepository<StudySession, Long> {

    @Query("SELECT COALESCE(SUM(s.durationMinutes), 0) FROM StudySession s WHERE s.user.id = :userId")
    Long sumTotalMinutesByUserId(@Param("userId") Long userId);

    @Query("""
            SELECT COALESCE(SUM(s.durationMinutes), 0)
            FROM StudySession s
            WHERE s.user.id = :userId
              AND s.completedAt >= :startOfDay
              AND s.completedAt < :endOfDay
            """)
    Long sumTodayMinutesByUserId(
            @Param("userId") Long userId,
            @Param("startOfDay") LocalDateTime startOfDay,
            @Param("endOfDay") LocalDateTime endOfDay);

    long countByUserId(Long userId);
}
