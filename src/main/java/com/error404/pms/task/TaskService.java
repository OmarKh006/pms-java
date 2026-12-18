package com.error404.pms.task;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.error404.pms.common.exception.BadRequestException;
import com.error404.pms.common.exception.ForbiddenException;
import com.error404.pms.common.exception.NotFoundException;
import com.error404.pms.task.dto.TaskRequest;
import com.error404.pms.task.dto.TaskResponse;
import com.error404.pms.team.Team;
import com.error404.pms.team.TeamMemberRepository;
import com.error404.pms.team.TeamPermissions;
import com.error404.pms.team.TeamRepository;
import com.error404.pms.user.User;
import com.error404.pms.user.UserRepository;
import com.error404.pms.user.dto.UserResponse;
import com.error404.pms.task.dto.StatusRequest;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;
    private final TeamPermissions permissions;

    @Transactional
    public TaskResponse create(Long teamId, TaskRequest request, User currentUser) {
        Team team = getTeamOrThrow(teamId);
        requireManage(currentUser, team);

        Task task = new Task();
        task.setTeam(team);
        task.setCreatedBy(currentUser);
        applyFields(task, request, team);

        return toResponse(taskRepository.save(task));
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listByTeam(Long teamId, User currentUser) {
        Team team = getTeamOrThrow(teamId);
        requireView(currentUser, team);

        return taskRepository.findByTeamIdWithPeople(teamId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse get(Long taskId, User currentUser) {
        Task task = getTaskOrThrow(taskId);
        requireView(currentUser, task.getTeam());
        return toResponse(task);
    }

    @Transactional
    public TaskResponse update(Long taskId, TaskRequest request, User currentUser) {
        Task task = getTaskOrThrow(taskId);
        Team team = task.getTeam();
        requireManage(currentUser, team);

        applyFields(task, request, team);
        return toResponse(task);
    }

    @Transactional
    public void delete(Long taskId, User currentUser) {
        Task task = getTaskOrThrow(taskId);
        requireManage(currentUser, task.getTeam());
        taskRepository.delete(task);
    }

    @Transactional
    public TaskResponse updateStatus(Long taskId, StatusRequest request, User currentUser) {
        Task task = getTaskOrThrow(taskId);

        if (!canMove(currentUser, task)) {
            throw new ForbiddenException("Only the team lead or the assignee can move this task");
        }

        task.setStatus(request.status());
        return toResponse(task);
    }

    private void applyFields(Task task, TaskRequest request, Team team) {
        task.setTitle(request.title().trim());

        String description = request.description();
        task.setDescription(description == null || description.isBlank() ? null : description.trim());

        task.setDeadline(request.deadline());

        if (request.priority() != null) {
            task.setPriority(request.priority());
        }

        task.setAssignee(resolveAssignee(team, request.assigneeId()));
    }

    private User resolveAssignee(Team team, Long assigneeId) {
        if (assigneeId == null) {
            return null;
        }
        if (!teamMemberRepository.existsByTeamIdAndUserId(team.getId(), assigneeId)) {
            throw new BadRequestException("Assignee must be a member of this team");
        }
        return userRepository.findById(assigneeId)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    private void requireView(User user, Team team) {
        if (!permissions.canViewTasks(user, team)) {
            throw new ForbiddenException("You do not have access to this team's tasks");
        }
    }

    private void requireManage(User user, Team team) {
        if (!permissions.canManageTasks(user, team)) {
            throw new ForbiddenException("Only the team lead can create, edit or delete tasks");
        }
    }

    private Team getTeamOrThrow(Long teamId) {
        return teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));
    }

    private Task getTaskOrThrow(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new NotFoundException("Task not found"));
    }

    private TaskResponse toResponse(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getTeam().getId(),
                task.getTitle(),
                task.getDescription(),
                toUserResponse(task.getAssignee()),
                task.getDeadline(),
                task.getPriority(),
                task.getStatus(),
                toUserResponse(task.getCreatedBy()),
                task.getCreatedAt());
    }

    private UserResponse toUserResponse(User user) {
        return user == null ? null
                : new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }

    private boolean canMove(User user, Task task) {
        if (permissions.isLeadOf(user, task.getTeam())) {
            return true;
        }
        User assignee = task.getAssignee();
        return assignee != null && assignee.getId().equals(user.getId());
    }
}