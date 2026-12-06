package ru.tmobile.generator.security;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.stereotype.Component;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import ru.tmobile.generator.config.BackendAuthProperties;

@Component
public class BackendServiceTokenProvider {

    private static final Duration TOKEN_TTL = Duration.ofMinutes(15);

    private final BackendAuthProperties properties;
    private final SecretKey signingKey;

    public BackendServiceTokenProvider(BackendAuthProperties properties) {
        this.properties = properties;
        this.signingKey = Keys.hmacShaKeyFor(
                properties.getJwtSecret().getBytes(StandardCharsets.UTF_8));
    }

    public String getToken() {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(properties.getServiceUserId().toString())
                .claim("user_id", properties.getServiceUserId())
                .claim("role", properties.getServiceRole())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(TOKEN_TTL)))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }
}