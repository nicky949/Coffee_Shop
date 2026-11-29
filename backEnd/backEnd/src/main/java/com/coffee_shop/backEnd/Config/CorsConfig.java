package com.coffee_shop.backEnd.Config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class CorsConfig {
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        // Thay bằng URL frontend của bạn (VD: Vite 5173, CRA/Next 3000)
        config.setAllowedOrigins(List.of(
                "http://localhost:5173"));

        // Các HTTP method cho phép (bắt buộc có OPTIONS cho preflight)
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));

        // Cho phép các header (VD: Authorization cho JWT, Content-Type cho JSON)
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));

        // Cho phép gửi cookie / credentials (nếu cần)
        config.setAllowCredentials(true);

        // Cache kết quả preflight trong 1 giờ (giảm số lần gửi OPTIONS)
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

}
