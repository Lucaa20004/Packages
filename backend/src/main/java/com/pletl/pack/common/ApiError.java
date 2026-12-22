package com.pletl.pack.common;

import java.util.Map;

/** JSON body of every error response. */
public record ApiError(String error, Map<String, Object> params, Map<String, String> fieldErrors) {
}
