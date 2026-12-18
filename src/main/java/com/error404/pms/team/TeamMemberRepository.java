package com.error404.pms.team;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeamMemberRepository extends JpaRepository<TeamMember, TeamMemberId> {

    boolean existsByTeamIdAndUserId(Long teamId, Long userId);

    List<TeamMember> findByTeamId(Long teamId);

    List<TeamMember> findByUserId(Long userId);

    @Query("select tm from TeamMember tm join fetch tm.user u where tm.team.id = :teamId order by u.name")
    List<TeamMember> findByTeamIdWithUser(@Param("teamId") Long teamId);
}