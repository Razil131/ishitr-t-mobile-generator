package ru.tmobile.generator.config;

import java.io.IOException;

import org.springframework.http.HttpRequest;
import org.springframework.http.client.ClientHttpRequestExecution;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.http.client.ClientHttpResponse;

import lombok.RequiredArgsConstructor;
import ru.tmobile.generator.security.BackendServiceTokenProvider;

@RequiredArgsConstructor
public class BackendAuthInterceptor implements ClientHttpRequestInterceptor {

    private final BackendServiceTokenProvider tokenProvider;
    private final String backendBaseUrl;

    @Override
    public ClientHttpResponse intercept(HttpRequest request,
                                        byte[] body,
                                        ClientHttpRequestExecution execution) throws IOException {
        if (request.getURI().toString().startsWith(backendBaseUrl)) {
            request.getHeaders().setBearerAuth(tokenProvider.getToken());
        }
        return execution.execute(request, body);
    }
}