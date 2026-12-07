package com.error404.pms.user.dto;

import com.error404.pms.user.Role;

public record UserResponse(Long id, String name, String email, Role role) {}