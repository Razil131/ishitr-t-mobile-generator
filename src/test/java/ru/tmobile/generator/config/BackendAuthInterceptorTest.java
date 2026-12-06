package ru.tmobile.generator.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.ClientHttpRequestExecution;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.mock.http.client.MockClientHttpResponse;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import ru.tmobile.generator.security.BackendServiceTokenProvider;

class BackendAuthInterceptorTest {

    private static final String SECRET = "test-secret-key-with-at-least-32-bytes-length";

    @Test
    void addsValidServiceTokenToOutboundRequest() throws Exception {
        BackendAuthProperties properties = new BackendAuthProperties();
        properties.setJwtSecret(SECRET);
        BackendServiceTokenProvider tokenProvider = new BackendServiceTokenProvider(properties);
        BackendAuthInterceptor interceptor =
                new BackendAuthInterceptor(tokenProvider, "http://localhost:8080");

        MockClientHttpRequest request =
                new MockClientHttpRequest(HttpMethod.GET, URI.create("http://localhost:8080/api/v1/users"));
        ClientHttpRequestExecution execution = mock(ClientHttpRequestExecution.class);
        when(execution.execute(any(), any()))
                .thenReturn(new MockClientHttpResponse(new byte[0], HttpStatus.OK));

        interceptor.intercept(request, new byte[0], execution);

        String authorization = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        assertThat(authorization).isNotNull().startsWith("Bearer ");

        SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(authorization.substring("Bearer ".length()))
                .getPayload();

        assertThat(claims.get("user_id", Long.class)).isEqualTo(1L);
        assertThat(claims.get("role", String.class)).isEqualTo("ADMIN");
    }

    @Test
    void doesNotLeakTokenToForeignHost() throws Exception {
        BackendAuthProperties properties = new BackendAuthProperties();
        properties.setJwtSecret(SECRET);
        BackendServiceTokenProvider tokenProvider = new BackendServiceTokenProvider(properties);
        BackendAuthInterceptor interceptor =
                new BackendAuthInterceptor(tokenProvider, "http://localhost:8080");

        MockClientHttpRequest request =
                new MockClientHttpRequest(HttpMethod.GET, URI.create("http://evil.example.com/api/v1/users"));
        ClientHttpRequestExecution execution = mock(ClientHttpRequestExecution.class);
        when(execution.execute(any(), any()))
                .thenReturn(new MockClientHttpResponse(new byte[0], HttpStatus.OK));

        interceptor.intercept(request, new byte[0], execution);

        assertThat(request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION)).isNull();
    }
}