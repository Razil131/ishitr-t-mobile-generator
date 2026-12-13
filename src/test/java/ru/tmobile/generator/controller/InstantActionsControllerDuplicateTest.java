package ru.tmobile.generator.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import ru.tmobile.generator.model.ConsumptionEvent;
import ru.tmobile.generator.model.GeneratorApiModels.DuplicateEventsRequest;
import ru.tmobile.generator.model.ResourceType;
import ru.tmobile.generator.service.BackgroundGenerationService;
import ru.tmobile.generator.service.ConsumptionEventPublisher;
import ru.tmobile.generator.service.VirtualClockService;

@ExtendWith(MockitoExtension.class)
class InstantActionsControllerDuplicateTest {

    @Mock ConsumptionEventPublisher publisher;
    @Mock VirtualClockService virtualClock;
    @Mock BackgroundGenerationService backgroundGenerationService;

    InstantActionsController controller;

    @BeforeEach
    void setUp() {
        when(virtualClock.instant()).thenReturn(Instant.parse("2026-12-13T10:00:00Z"));
        controller = new InstantActionsController(
            publisher, virtualClock, backgroundGenerationService, "Europe/Moscow");
    }

    @Test
    void publishesRequestedNumberOfCopiesWithTheSameEventId() {
        ResponseEntity<Map<String, Object>> response = controller.duplicateEvents(
            new DuplicateEventsRequest(42L, ResourceType.TRAFFIC, 0.5, 5));

        ArgumentCaptor<ConsumptionEvent> events = ArgumentCaptor.forClass(ConsumptionEvent.class);
        verify(publisher, times(5)).publish(events.capture());

        List<ConsumptionEvent> published = events.getAllValues();
        assertEquals(5, published.size());
        assertEquals(1, published.stream().map(event -> event.eventId().toString()).distinct().count());
        assertTrue(published.stream().allMatch(event -> event.userId().equals(42L)));
        assertTrue(published.stream().allMatch(event -> event.amount() == 0.5));

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertEquals(5, response.getBody().get("repeat_count"));
        assertEquals(published.get(0).eventId().toString(), response.getBody().get("event_id"));
    }
}
