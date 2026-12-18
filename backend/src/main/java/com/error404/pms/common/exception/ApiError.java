package com.error404.pms.common.exception;

import java.util.Map;

public record ApiError(int status, String error, String message, Map<String, String> fieldErrors) {}