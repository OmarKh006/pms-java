package com.error404.pms.team.dto;

import com.error404.pms.user.dto.UserResponse;

public record TeamResponse(Long id, String name, UserResponse lead) {}