package com.error404.pms.team;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.error404.pms.team.dto.TeamRequest;
import com.error404.pms.team.dto.TeamResponse;
import com.error404.pms.user.User;
import com.error404.pms.user.UserRepository;
import com.error404.pms.user.dto.UserResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TeamService {

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;
    private final TeamPermissions permissions;

    @Transactional
    public TeamResponse create(TeamRequest request) {
        String name = request.name().trim();

        if (teamRepository.existsByName(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Team name already exists");
        }

        Team team = new Team();
        team.setName(name);
        return toResponse(teamRepository.save(team));
    }

    @Transactional(readOnly = true)
    public List<TeamResponse> findAll() {
        return teamRepository.findAllWithLead().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<TeamResponse> findMine(User currentUser) {
        return teamRepository.findAllForUser(currentUser.getId()).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public TeamResponse findById(Long teamId, User currentUser) {
        Team team = getOrThrow(teamId);

        if (!permissions.canViewTeam(currentUser, team)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not belong to this team");
        }
        return toResponse(team);
    }

    @Transactional
    public TeamResponse assignLead(Long teamId, Long userId) {
        Team team = getOrThrow(teamId);
        User newLead = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        team.setLead(newLead);
        addMemberIfAbsent(team, newLead);
        return toResponse(team);
    }

    private void addMemberIfAbsent(Team team, User user) {
        if (teamMemberRepository.existsByTeamIdAndUserId(team.getId(), user.getId())) {
            return;
        }
        TeamMember member = new TeamMember();
        member.setId(new TeamMemberId(team.getId(), user.getId()));
        member.setTeam(team);
        member.setUser(user);
        teamMemberRepository.save(member);
    }

    private Team getOrThrow(Long teamId) {
        return teamRepository.findById(teamId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Team not found"));
    }

    private TeamResponse toResponse(Team team) {
        User lead = team.getLead();
        UserResponse leadResponse = (lead == null) ? null
                : new UserResponse(lead.getId(), lead.getName(), lead.getEmail(), lead.getRole());
        return new TeamResponse(team.getId(), team.getName(), leadResponse);
    }
}