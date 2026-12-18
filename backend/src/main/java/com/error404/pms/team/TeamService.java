package com.error404.pms.team;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.error404.pms.common.exception.ConflictException;
import com.error404.pms.common.exception.ForbiddenException;
import com.error404.pms.common.exception.NotFoundException;
import com.error404.pms.team.dto.MemberResponse;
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
            throw new ConflictException("Team name already exists");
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
            throw new ForbiddenException("You do not belong to this team");
        }
        return toResponse(team);
    }

    @Transactional
    public TeamResponse assignLead(Long teamId, Long userId) {
        Team team = getOrThrow(teamId);
        User newLead = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        team.setLead(newLead);

        if (!teamMemberRepository.existsByTeamIdAndUserId(team.getId(), newLead.getId())) {
            saveMember(team, newLead);
        }
        return toResponse(team);
    }

    @Transactional
    public MemberResponse addMember(Long teamId, String email, User currentUser) {
        Team team = getOrThrow(teamId);

        if (!permissions.canAddMembers(currentUser, team)) {
            throw new ForbiddenException("Only an Admin or the team lead can add members");
        }

        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new NotFoundException("No user with this email"));

        if (teamMemberRepository.existsByTeamIdAndUserId(team.getId(), user.getId())) {
            throw new ConflictException("User is already a member of this team");
        }

        return toMemberResponse(saveMember(team, user), team);
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> listMembers(Long teamId, User currentUser) {
        Team team = getOrThrow(teamId);

        if (!permissions.canViewMembers(currentUser, team)) {
            throw new ForbiddenException("Only an Admin or the team lead can see the member list");
        }

        return teamMemberRepository.findByTeamIdWithUser(team.getId()).stream()
                .map(member -> toMemberResponse(member, team))
                .toList();
    }

    private TeamMember saveMember(Team team, User user) {
        TeamMember member = new TeamMember();
        member.setId(new TeamMemberId(team.getId(), user.getId()));
        member.setTeam(team);
        member.setUser(user);
        return teamMemberRepository.save(member);
    }

    private Team getOrThrow(Long teamId) {
        return teamRepository.findById(teamId)
                .orElseThrow(() -> new NotFoundException("Team not found"));
    }

    private TeamResponse toResponse(Team team) {
        User lead = team.getLead();
        UserResponse leadResponse = (lead == null) ? null
                : new UserResponse(lead.getId(), lead.getName(), lead.getEmail(), lead.getRole());
        return new TeamResponse(team.getId(), team.getName(), leadResponse);
    }

    private MemberResponse toMemberResponse(TeamMember member, Team team) {
        User user = member.getUser();
        return new MemberResponse(user.getId(), user.getName(), user.getEmail(),
                member.getJoinedAt(), permissions.isLeadOf(user, team));
    }
}