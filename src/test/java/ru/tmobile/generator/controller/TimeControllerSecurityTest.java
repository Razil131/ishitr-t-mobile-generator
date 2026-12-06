package ru.tmobile.generator.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import ru.tmobile.generator.config.GeneratorSecurityProperties;
import ru.tmobile.generator.service.VirtualClockService;

@WebMvcTest(controllers = TimeController.class, properties = "generator.api-key=test-key")
@EnableConfigurationProperties(GeneratorSecurityProperties.class)
class TimeControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private VirtualClockService virtualClockService;

    @Test
    void returnsUnauthorizedWithoutKey() throws Exception {
        mockMvc.perform(get("/api/v1/generator/time"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error_code").value("UNAUTHORIZED"));
    }

    @Test
    void returnsForbiddenWithWrongKey() throws Exception {
        mockMvc.perform(get("/api/v1/generator/time").header("X-API-Key", "wrong"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("FORBIDDEN"));
    }

    @Test
    void returnsStatusWithValidKey() throws Exception {
        when(virtualClockService.getRealTime()).thenReturn(Instant.parse("2026-01-01T00:00:00Z"));
        when(virtualClockService.instant()).thenReturn(Instant.parse("2026-01-01T00:00:00Z"));
        when(virtualClockService.getMultiplier()).thenReturn(1);
        when(virtualClockService.isPaused()).thenReturn(false);

        mockMvc.perform(get("/api/v1/generator/time").header("X-API-Key", "test-key"))
                .andExpect(status().isOk());
    }
}