package ru.tmobile.generator.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import ru.tmobile.generator.config.GeneratorSecurityProperties;
import tools.jackson.databind.json.JsonMapper;

class ApiKeyAuthenticationFilterTest {

    private ApiKeyAuthenticationFilter filter;

    @BeforeEach
    void setUp() {
        GeneratorSecurityProperties properties = new GeneratorSecurityProperties();
        properties.setApiKey("test-key");
        filter = new ApiKeyAuthenticationFilter(properties, JsonMapper.builder().build());
    }

    @Test
    void returnsUnauthorizedWhenHeaderMissing() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/generator/time");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertThat(response.getStatus()).isEqualTo(401);
        assertThat(response.getContentAsString()).contains("\"error_code\":\"UNAUTHORIZED\"");
        assertThat(response.getContentAsString()).contains("\"trace_id\"");
        assertThat(response.getContentAsString()).contains("\"timestamp\"");
    }

    @Test
    void returnsUnauthorizedWhenHeaderBlank() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/generator/time");
        request.addHeader("X-API-Key", "   ");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertThat(response.getStatus()).isEqualTo(401);
        assertThat(response.getContentAsString()).contains("\"error_code\":\"UNAUTHORIZED\"");
    }

    @Test
    void returnsForbiddenWhenKeyMismatch() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/generator/time");
        request.addHeader("X-API-Key", "wrong-key");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertThat(response.getStatus()).isEqualTo(403);
        assertThat(response.getContentAsString()).contains("\"error_code\":\"FORBIDDEN\"");
    }

    @Test
    void passesThroughWithValidKey() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/generator/time");
        request.addHeader("X-API-Key", "test-key");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertThat(chain.getRequest()).isNotNull();
        assertThat(response.getStatus()).isEqualTo(200);
    }

    @Test
    void skipsPublicPaths() throws Exception {
        for (String path : new String[]{"/", "/index.html", "/assets/app.js", "/health", "/ready"}) {
            MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
            MockFilterChain chain = new MockFilterChain();

            filter.doFilter(request, new MockHttpServletResponse(), chain);

            assertThat(chain.getRequest()).as(path).isNotNull();
        }
    }

    @Test
    void protectsApiPaths() throws Exception {
        for (String path : new String[]{"/api", "/api/time/status", "/api/v1/users", "/api/v1/generator/time"}) {
            MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
            MockHttpServletResponse response = new MockHttpServletResponse();

            filter.doFilter(request, response, new MockFilterChain());

            assertThat(response.getStatus()).as(path).isEqualTo(401);
        }
    }
}