package ru.tmobile.generator.model;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public final class GeneratorApiModels {

    private GeneratorApiModels() {}

    public record StartUserGenerationRequest(
        @NotNull @JsonProperty("user_id") Long userId,
        @NotNull @JsonProperty("resource_type") ResourceType resourceType,
        @NotNull @JsonProperty("mode") GenerationMode mode,
        @JsonProperty("profile_type") ProfileType profileType,
        @Min(1) @JsonProperty("interval_seconds") Integer intervalSeconds
    ) {}

    public record StopUserGenerationRequest(
        @NotNull @JsonProperty("user_id") Long userId,
        @NotNull @JsonProperty("resource_type") ResourceType resourceType
    ) {}

    public record StartAllGenerationRequest(
        @NotNull @JsonProperty("resource_type") ResourceType resourceType,
        @NotNull @JsonProperty("mode") GenerationMode mode,
        @JsonProperty("profile_type") ProfileType profileType,
        @Min(1) @JsonProperty("interval_seconds") Integer intervalSeconds
    ) {}

    public record GenerationStatusResponse(
        @JsonProperty("active_tasks") java.util.List<TaskInfo> activeTasks
    ) {}

    public record TaskInfo(
        @JsonProperty("user_id") Long userId,
        @JsonProperty("resource_type") ResourceType resourceType,
        @JsonProperty("mode") GenerationMode mode,
        @JsonProperty("profile_type") ProfileType profileType,
        @JsonProperty("interval_seconds") int intervalSeconds,
        @JsonProperty("task_type") String taskType,
        @JsonProperty("started_at") String startedAt
    ) {}

    public record InstantDeductRequest(
        @NotNull @JsonProperty("user_id") Long userId,
        @NotNull @JsonProperty("resource_type") ResourceType resourceType,
        @NotNull @JsonProperty("amount") Double amount
    ) {}

    /**
     * Publishes the same consumption event several times (same event_id) to demonstrate
     * the backend idempotency rule BR-04.
     */
    public record DuplicateEventsRequest(
        @NotNull @JsonProperty("user_id") Long userId,
        @NotNull @JsonProperty("resource_type") ResourceType resourceType,
        @NotNull @DecimalMin("0.01") @JsonProperty("amount") Double amount,
        @NotNull @Min(2) @Max(50) @JsonProperty("repeat_count") Integer repeatCount
    ) {}

    public record AnomalyStartRequest(
        @NotNull @JsonProperty("user_id") Long userId,
        @NotNull @JsonProperty("resource_type") ResourceType resourceType,
        @NotEmpty @Valid @JsonProperty("user_limits") java.util.List<UserLimitSnapshot> userLimits
    ) {}

    public record UserLimitSnapshot(
        @NotNull @JsonProperty("resource_type") ResourceType resourceType,
        @NotNull @JsonProperty("limit_value") Double limitValue
    ) {}

    public record AnomalyStopRequest(
        @NotNull @JsonProperty("user_id") Long userId
    ) {}

    public record DelayedEventRequest(
        @NotNull @JsonProperty("user_id") Long userId,
        @NotNull @JsonProperty("resource_type") ResourceType resourceType,
        @NotNull @JsonProperty("amount") Double amount,
        @NotNull @Min(1) @JsonProperty("hours_ago") Integer hoursAgo
    ) {}

    public record MassGenerationStartResponse(
        @JsonProperty("total_active_users") int totalActiveUsers,
        @JsonProperty("started_count") int startedCount,
        @JsonProperty("ignored_count") int ignoredCount,
        @JsonProperty("message") String message
    ) {}
}
