package com.error404.pms.task.dto;

import com.error404.pms.task.TaskStatus;

import jakarta.validation.constraints.NotNull;

public record StatusRequest(
        @NotNull
        TaskStatus status) {}