package com.pletl.pack.common;

import org.springframework.http.HttpStatus;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * An error the user should see. {@code error} and the {@code fieldErrors} values are message
 * keys (e.g. "route.inUse"); the frontend translates them using {@code params}.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String error;
    private final Map<String, Object> params;
    private final Map<String, String> fieldErrors;

    public ApiException(HttpStatus status, String error, Map<String, Object> params, Map<String, String> fieldErrors) {
        super(error);
        this.status = status;
        this.error = error;
        this.params = params == null ? Map.of() : Map.copyOf(params);
        this.fieldErrors = fieldErrors == null ? Map.of() : new LinkedHashMap<>(fieldErrors);
    }

    public static ApiException notFound(String error) {
        return new ApiException(HttpStatus.NOT_FOUND, error, null, null);
    }

    public static ApiException conflict(String error, Map<String, Object> params) {
        return new ApiException(HttpStatus.CONFLICT, error, params, null);
    }

    public static ApiException badRequest(String error, Map<String, Object> params) {
        return new ApiException(HttpStatus.BAD_REQUEST, error, params, null);
    }

    public static ApiException invalidFields(Map<String, String> fieldErrors) {
        return new ApiException(HttpStatus.BAD_REQUEST, "validation", null, fieldErrors);
    }

    public HttpStatus status() {
        return status;
    }

    public ApiError body() {
        return new ApiError(error, params, fieldErrors);
    }
}
