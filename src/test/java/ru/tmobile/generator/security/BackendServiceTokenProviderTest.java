package ru.tmobile.generator.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import javax.crypto.SecretKey;

import org.junit.jupiter.api.Test;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import ru.tmobile.generator.config.BackendAuthProperties;

class BackendServiceTokenProviderTest {

    private static final String SECRET = "test-secret-key-with-at-least-32-bytes-length";

    @Test
    void tokenContainsClaimsExpectedByBackendCoreApi() {
        BackendAuthProperties properties = new BackendAuthProperties();
        properties.setJwtSecret(SECRET);
        properties.setServiceUserId(42L);
        properties.setServiceRole("ADMIN");

        String token = new BackendServiceTokenProvider(properties).getToken();

        SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        assertThat(claims.get("user_id", Long.class)).isEqualTo(42L);
        assertThat(claims.get("role", String.class)).isEqualTo("ADMIN");
        assertThat(claims.getSubject()).isEqualTo("42");
        assertThat(claims.getExpiration()).isAfter(new Date());
    }

    @Test
    void defaultsToFirstSeededUserAndAdminRole() {
        BackendAuthProperties properties = new BackendAuthProperties();
        properties.setJwtSecret(SECRET);

        String token = new BackendServiceTokenProvider(properties).getToken();

        SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        assertThat(claims.get("user_id", Long.class)).isEqualTo(1L);
        assertThat(claims.get("role", String.class)).isEqualTo("ADMIN");
    }
}