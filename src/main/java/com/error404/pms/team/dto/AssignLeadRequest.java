package com.error404.pms.team.dto;

import jakarta.validation.constraints.NotNull;

public record AssignLeadRequest(
        @NotNull
        Long userId) {}