package com.backend.backend.rating;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface RatingRepository extends JpaRepository<Rating, Long> {
    /** Newest first */
    @Query("""
        select distinct g from Rating g left join fetch g.good join HelpRequest r on r.id = g.requestId
        where r.volunteerId = :volunteerId
        order by g.createdAt desc""")
    List<Rating> findByVolunteer(Long volunteerId);

    @Modifying(flushAutomatically = true)
    @Query(nativeQuery = true, value = "delete from rating where created_by = :userId")
    void deleteByAuthor(Long userId);
}
