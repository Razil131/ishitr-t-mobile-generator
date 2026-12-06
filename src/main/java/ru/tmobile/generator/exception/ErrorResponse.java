package ru.tmobile.generator.exception;

public record ErrorResponse(
    String error_code,
    String message,
    String timestamp,
    String trace_id,
    Object details
) {}