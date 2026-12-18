package com.error404.pms.task;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PatchMapping;

import com.error404.pms.task.dto.StatusRequest;
import com.error404.pms.task.dto.TaskRequest;
import com.error404.pms.task.dto.TaskResponse;
import com.error404.pms.user.User;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    @PostMapping("/teams/{teamId}/tasks")
    @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse create(@PathVariable Long teamId,
                               @Valid @RequestBody TaskRequest request,
                               @AuthenticationPrincipal User user) {
        return taskService.create(teamId, request, user);
    }

    @GetMapping("/teams/{teamId}/tasks")
    public List<TaskResponse> list(@PathVariable Long teamId, @AuthenticationPrincipal User user) {
        return taskService.listByTeam(teamId, user);
    }

    @GetMapping("/tasks/{id}")
    public TaskResponse get(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return taskService.get(id, user);
    }

    @PutMapping("/tasks/{id}")
    public TaskResponse update(@PathVariable Long id,
                               @Valid @RequestBody TaskRequest request,
                               @AuthenticationPrincipal User user) {
        return taskService.update(id, request, user);
    }

    @DeleteMapping("/tasks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal User user) {
        taskService.delete(id, user);
    }

    @PatchMapping("/tasks/{id}/status")
    public TaskResponse updateStatus(@PathVariable Long id,
                                     @Valid @RequestBody StatusRequest request,
                                     @AuthenticationPrincipal User user) {
        return taskService.updateStatus(id, request, user);
    }
}