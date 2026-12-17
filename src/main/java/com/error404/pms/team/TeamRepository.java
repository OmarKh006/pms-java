package com.error404.pms.team;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeamRepository extends JpaRepository<Team, Long> {

    Optional<Team> findByName(String name);

    boolean existsByName(String name);

    @Query("select t from Team t left join fetch t.lead order by t.name")
    List<Team> findAllWithLead();

    @Query("""
           select t from Team t left join fetch t.lead
           where t.lead.id = :userId
              or t.id in (select tm.team.id from TeamMember tm where tm.user.id = :userId)
           order by t.name
           """)
    List<Team> findAllForUser(@Param("userId") Long userId);
}