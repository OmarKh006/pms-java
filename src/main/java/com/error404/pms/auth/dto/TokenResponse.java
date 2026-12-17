package com.error404.pms.auth.dto;

import com.error404.pms.user.dto.UserResponse;

public record TokenResponse(String accessToken, String tokenType, UserResponse user) {}