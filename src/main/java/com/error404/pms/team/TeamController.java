package com.error404.pms.team;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.error404.pms.team.dto.AssignLeadRequest;
import com.error404.pms.team.dto.TeamRequest;
import com.error404.pms.team.dto.TeamResponse;
import com.error404.pms.user.User;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import com.error404.pms.team.dto.AddMemberRequest;
import com.error404.pms.team.dto.MemberResponse;

@RestController
@RequestMapping("/api/teams")
@RequiredArgsConstructor
public class TeamController {

    private final TeamService teamService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public TeamResponse create(@Valid @RequestBody TeamRequest request) {
        return teamService.create(request);
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<TeamResponse> listAll() {
        return teamService.findAll();
    }

    @GetMapping("/mine")
    public List<TeamResponse> mine(@AuthenticationPrincipal User user) {
        return teamService.findMine(user);
    }

    @GetMapping("/{id}")
    public TeamResponse get(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return teamService.findById(id, user);
    }

    @PutMapping("/{id}/lead")
    @PreAuthorize("hasRole('ADMIN')")
    public TeamResponse assignLead(@PathVariable Long id, @Valid @RequestBody AssignLeadRequest request) {
        return teamService.assignLead(id, request.userId());
    }

    @PostMapping("/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    public MemberResponse addMember(@PathVariable Long id,
                                    @Valid @RequestBody AddMemberRequest request,
                                    @AuthenticationPrincipal User user) {
        return teamService.addMember(id, request.email(), user);
    }

    @GetMapping("/{id}/members")
    public List<MemberResponse> members(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return teamService.listMembers(id, user);
    }
}