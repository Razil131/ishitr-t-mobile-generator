package ru.tmobile.generator.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import lombok.Data;

@Data
@Component
@ConfigurationProperties(prefix = "generator")
public class GeneratorSecurityProperties {

    private String apiKey;

    @PostConstruct
    void validate() {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("GENERATOR_API_KEY environment variable is not set");
        }
    }
}