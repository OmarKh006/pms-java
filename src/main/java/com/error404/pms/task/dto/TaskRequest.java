package com.error404.pms.task.dto;

import java.time.LocalDateTime;

import com.error404.pms.task.Priority;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TaskRequest(
        @NotBlank @Size(max = 200)
        String title,

        @Size(max = 2000)
        String description,

        Long assigneeId,

        @NotNull
        LocalDateTime deadline,

        Priority priority) {}