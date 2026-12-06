package ru.tmobile.generator.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

import ru.tmobile.generator.security.BackendServiceTokenProvider;

@Configuration
public class WebClientConfig {

    private final BackendServiceTokenProvider tokenProvider;
    private final String backendBaseUrl;

    public WebClientConfig(BackendServiceTokenProvider tokenProvider,
                           @Value("${backend.api.base-url:http://localhost:8080}") String backendBaseUrl) {
        this.tokenProvider = tokenProvider;
        this.backendBaseUrl = backendBaseUrl.replaceAll("/+$", "");
    }

    @Bean
    public RestTemplate restTemplate() {
        RestTemplate restTemplate = new RestTemplate();
        restTemplate.getInterceptors().add(new BackendAuthInterceptor(tokenProvider, backendBaseUrl));
        return restTemplate;
    }
}