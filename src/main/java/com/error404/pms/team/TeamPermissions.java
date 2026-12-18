package com.error404.pms.team;

import org.springframework.stereotype.Component;

import com.error404.pms.user.Role;
import com.error404.pms.user.User;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class TeamPermissions {

    private final TeamMemberRepository teamMemberRepository;

    public boolean isAdmin(User user) {
        return user.getRole() == Role.ADMIN;
    }

    public boolean isLeadOf(User user, Team team) {
        return team.getLead() != null && team.getLead().getId().equals(user.getId());
    }

    public boolean isMemberOf(User user, Team team) {
        return teamMemberRepository.existsByTeamIdAndUserId(team.getId(), user.getId());
    }

    public boolean canAddMembers(User user, Team team) {
        return isAdmin(user) || isLeadOf(user, team);
    }

    public boolean canViewTeam(User user, Team team) {
        return isAdmin(user) || isLeadOf(user, team) || isMemberOf(user, team);
    }

    public boolean canViewMembers(User user, Team team) {
        return isAdmin(user) || isLeadOf(user, team);
    }

    public boolean canViewTasks(User user, Team team) {
        return isLeadOf(user, team) || isMemberOf(user, team);
    }

    public boolean canManageTasks(User user, Team team) {
        return isLeadOf(user, team);
    }
}