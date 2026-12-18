package ru.tmobile.generator.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ru.tmobile.generator.client.BackendUsersClient;
import ru.tmobile.generator.model.GeneratorApiModels.GenerationStatusResponse;
import ru.tmobile.generator.model.GeneratorApiModels.MassGenerationStartResponse;
import ru.tmobile.generator.model.GeneratorApiModels.StartAllGenerationRequest;
import ru.tmobile.generator.model.GeneratorApiModels.StartUserGenerationRequest;
import ru.tmobile.generator.model.GeneratorApiModels.StopUserGenerationRequest;
import ru.tmobile.generator.model.GeneratorApiModels.TaskInfo;
import ru.tmobile.generator.model.ProfileType;
import ru.tmobile.generator.service.BackgroundGenerationService;

@Slf4j
@RestController
@RequestMapping("/api/v1/generator/events/background")
@RequiredArgsConstructor
public class GeneratorController {

    private final BackgroundGenerationService backgroundGenerationService;
    private final BackendUsersClient backendUsersClient;

    @PostMapping("/user/start")
    public ResponseEntity<Map<String, String>> startUserGeneration(
            @Valid @RequestBody StartUserGenerationRequest request
    ) {
        log.info("Starting generation for user {} type {}", request.userId(), request.resourceType());
        
        ProfileType profile = request.profileType() != null ? request.profileType() : ProfileType.STANDARD;
        int interval = request.intervalSeconds() != null ? request.intervalSeconds() : 60;

        backgroundGenerationService.startBackgroundGeneration(
                request.userId(),
                request.resourceType(),
                request.mode(),
                profile,
                interval
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "status", "started",
                "user_id", request.userId().toString(),
                "resource_type", request.resourceType().name()
        ));
    }

    @PostMapping("/user/stop")
    public ResponseEntity<Map<String, String>> stopUserGeneration(
            @Valid @RequestBody StopUserGenerationRequest request
    ) {
        log.info("Stopping generation for user {} type {}", request.userId(), request.resourceType());
        
        backgroundGenerationService.stopBackgroundGeneration(request.userId(), request.resourceType());

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "status", "stopped",
                "user_id", request.userId().toString(),
                "resource_type", request.resourceType().name()
        ));
    }

    @PostMapping("/all/start")
    public ResponseEntity<MassGenerationStartResponse> startAllGeneration(
            @Valid @RequestBody StartAllGenerationRequest request
    ) {
        log.info("Starting mass generation for all users, type {}", request.resourceType());

        List<Long> userIds = backendUsersClient.getActiveUserIds();
        if (userIds.isEmpty()) {
            log.warn("No active users found in Backend");
            return ResponseEntity.ok(new MassGenerationStartResponse(0, 0, 0, "No active users found to start generation"));
        }

        ProfileType profile = request.profileType() != null ? request.profileType() : ProfileType.STANDARD;
        int interval = request.intervalSeconds() != null ? request.intervalSeconds() : 60;

        int startedCount = 0;
        int ignoredCount = 0;

        for (Long userId : userIds) {
            try {
                backgroundGenerationService.startBackgroundGeneration(
                        userId,
                        request.resourceType(),
                        request.mode(),
                        profile,
                        interval
                );
                startedCount++;
            } catch (Exception e) {
                ignoredCount++;
                log.debug("Ignored user {}: {}", userId, e.getMessage());
            }
        }

        String message = String.format("Массовая генерация запущена для %d пользователей. %d пользователей проигнорированы (уже активны).", startedCount, ignoredCount);

        return ResponseEntity.ok(new MassGenerationStartResponse(userIds.size(), startedCount, ignoredCount, message));
    }

    @GetMapping("/status")
    public ResponseEntity<GenerationStatusResponse> getStatus() {
        var tasks = backgroundGenerationService.getActiveTasksStatus().stream()
                .map(t -> new TaskInfo(
                        t.userId(),
                        t.resourceType(),
                        t.mode(),
                        t.profileType(),
                        t.intervalSeconds(),
                        t.taskType(),
                        t.startedAt()
                ))
                .toList();

        return ResponseEntity.ok(new GenerationStatusResponse(tasks));
    }
}
