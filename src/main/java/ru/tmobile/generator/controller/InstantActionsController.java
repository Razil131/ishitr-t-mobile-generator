package ru.tmobile.generator.controller;

import java.time.Instant;
import java.time.ZoneId;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import ru.tmobile.generator.model.ConsumptionEvent;
import ru.tmobile.generator.model.GeneratorApiModels.AnomalyStartRequest;
import ru.tmobile.generator.model.GeneratorApiModels.AnomalyStopRequest;
import ru.tmobile.generator.model.GeneratorApiModels.DelayedEventRequest;
import ru.tmobile.generator.model.GeneratorApiModels.DuplicateEventsRequest;
import ru.tmobile.generator.model.GeneratorApiModels.InstantDeductRequest;
import ru.tmobile.generator.service.BackgroundGenerationService;
import ru.tmobile.generator.service.ConsumptionEventPublisher;
import ru.tmobile.generator.service.VirtualClockService;

@Slf4j
@RestController
@RequestMapping("/api/v1/generator/events")
public class InstantActionsController {

    private final ConsumptionEventPublisher publisher;
    private final VirtualClockService virtualClock;
    private final BackgroundGenerationService backgroundGenerationService;
    private final ZoneId systemZoneId;

    public InstantActionsController(
            ConsumptionEventPublisher publisher,
            VirtualClockService virtualClock,
            BackgroundGenerationService backgroundGenerationService,
            @Value("${generator.timezone:Europe/Moscow}") String timezone
    ) {
        this.publisher = publisher;
        this.virtualClock = virtualClock;
        this.backgroundGenerationService = backgroundGenerationService;
        this.systemZoneId = ZoneId.of(timezone);
    }

    @PostMapping("/instant-deduct")
    public ResponseEntity<Map<String, Object>> instantDeduct(
            @Valid @RequestBody InstantDeductRequest request
    ) {
        log.info("Instant deduct for user {} type {} amount {}",
                request.userId(), request.resourceType(), request.amount());

        Instant now = virtualClock.instant();
        ConsumptionEvent event = ConsumptionEvent.create(
                request.userId(),
                request.resourceType(),
                request.amount(),
                now,
                systemZoneId
        );
        publisher.publish(event);

        return ResponseEntity.ok(Map.of(
                "status", "published",
                "event_id", event.eventId().toString(),
                "user_id", request.userId(),
                "resource_type", request.resourceType().name(),
                "amount", request.amount(),
                "event_timestamp", event.eventTimestamp()
        ));
    }

    @PostMapping("/anomaly/user/start")
    public ResponseEntity<Map<String, Object>> startAnomaly(
            @Valid @RequestBody AnomalyStartRequest request
    ) {
        log.info("Starting anomaly for user {} type {}", request.userId(), request.resourceType());

        backgroundGenerationService.startAnomaly(
                request.userId(),
                request.resourceType(),
                request.userLimits()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "status", "anomaly_started",
                "user_id", request.userId(),
                "resource_type", request.resourceType().name()
        ));
    }

    /**
     * Publishes one consumption event repeat_count times. Every message carries the same
     * event_id, so the backend must process exactly one of them (BR-04). This endpoint exists
     * to demonstrate idempotency from the admin UI.
     */
    @PostMapping("/duplicate")
    public ResponseEntity<Map<String, Object>> duplicateEvents(
            @Valid @RequestBody DuplicateEventsRequest request
    ) {
        log.info("Duplicate events for user {} type {} amount {} copies {}",
                request.userId(), request.resourceType(), request.amount(), request.repeatCount());

        ConsumptionEvent event = ConsumptionEvent.create(
                request.userId(),
                request.resourceType(),
                request.amount(),
                virtualClock.instant(),
                systemZoneId
        );

        for (int i = 0; i < request.repeatCount(); i++) {
            publisher.publish(event);
        }

        return ResponseEntity.ok(Map.of(
                "status", "published",
                "event_id", event.eventId().toString(),
                "user_id", request.userId(),
                "resource_type", request.resourceType().name(),
                "amount", request.amount(),
                "repeat_count", request.repeatCount()
        ));
    }

    @PostMapping("/anomaly/user/stop")
    public ResponseEntity<Map<String, Object>> stopAnomaly(
            @Valid @RequestBody AnomalyStopRequest request
    ) {
        log.info("Stopping anomaly for user {}", request.userId());

        backgroundGenerationService.stopAnomaly(request.userId());

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "status", "anomaly_stopped",
                "user_id", request.userId()
        ));
    }

    @PostMapping("/delayed")
    public ResponseEntity<Map<String, Object>> sendDelayedEvent(
            @Valid @RequestBody DelayedEventRequest request
    ) {
        log.info("Delayed event for user {} type {} amount {} hoursAgo {}",
                request.userId(), request.resourceType(), request.amount(), request.hoursAgo());

        Instant delayedTime = virtualClock.instant()
                .minusSeconds((long) request.hoursAgo() * 3600L);

        ConsumptionEvent event = ConsumptionEvent.create(
                request.userId(),
                request.resourceType(),
                request.amount(),
                delayedTime,
                systemZoneId
        );
        publisher.publish(event);

        return ResponseEntity.ok(Map.of(
                "status", "published",
                "event_id", event.eventId().toString(),
                "user_id", request.userId(),
                "resource_type", request.resourceType().name(),
                "amount", request.amount(),
                "event_timestamp", event.eventTimestamp(),
                "hours_ago", request.hoursAgo()
        ));
    }
}
