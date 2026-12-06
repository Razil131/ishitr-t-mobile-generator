package ru.tmobile.generator.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import lombok.Data;

@Data
@Component
@ConfigurationProperties(prefix = "backend.api.auth")
public class BackendAuthProperties {

    private String jwtSecret;
    private Long serviceUserId = 1L;
    private String serviceRole = "ADMIN";

    @PostConstruct
    void validate() {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET environment variable is not set; "
                            + "generator cannot authenticate against Backend Core API");
        }
    }
}