package ru.tmobile.generator.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import ru.tmobile.generator.config.GeneratorSecurityProperties;
import ru.tmobile.generator.exception.ErrorResponse;
import tools.jackson.databind.ObjectMapper;

@Component 
@RequiredArgsConstructor 
public class ApiKeyAuthenticationFilter extends OncePerRequestFilter {
    private static final String API_KEY_HEADER = "X-API-Key";

    private final GeneratorSecurityProperties properties;
    private final ObjectMapper objectMapper;

    @Override 
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !(path.equals("/api") || path.startsWith("/api/"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String provided = request.getHeader(API_KEY_HEADER);

        if (provided == null || provided.isBlank()) {
            writeError(response, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                "API key is missing");
            return;
        }

        byte[] expected = properties.getApiKey().getBytes(StandardCharsets.UTF_8);
        byte[] actual = provided.getBytes(StandardCharsets.UTF_8);

        if (!MessageDigest.isEqual(expected, actual)) {
            writeError(response, HttpStatus.FORBIDDEN, "FORBIDDEN",
                    "API key is invalid");
            return;
        }
        filterChain.doFilter(request, response);
    }

    private void writeError(HttpServletResponse response,
                            HttpStatus status,
                            String errorCode,
                            String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());

        ErrorResponse body = new ErrorResponse(
                errorCode,
                message,
                Instant.now().toString(),
                UUID.randomUUID().toString(),
                null);

        objectMapper.writeValue(response.getOutputStream(), body);
    }
    
}
