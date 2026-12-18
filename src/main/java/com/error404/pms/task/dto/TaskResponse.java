package com.error404.pms.task.dto;

import java.time.LocalDateTime;

import com.error404.pms.task.Priority;
import com.error404.pms.task.TaskStatus;
import com.error404.pms.user.dto.UserResponse;

public record TaskResponse(
        Long id,
        Long teamId,
        String title,
        String description,
        UserResponse assignee,
        LocalDateTime deadline,
        Priority priority,
        TaskStatus status,
        UserResponse createdBy,
        LocalDateTime createdAt) {}