package com.backend.backend.request;

import org.springframework.data.jpa.repository.*;
import java.time.Instant;
import java.util.List;

public interface HelpRequestRepository extends JpaRepository<HelpRequest, Long> {
    @Query("""
        select r from HelpRequest r join fetch r.caredPerson p
        where p.userId = :userId or r.volunteerId = :userId
            or exists (select 1 from Caregiver c where c.caredPersonId = p.id and c.userId = :userId)
        order by r.startsAt""")
    List<HelpRequest> findVisibleTo(Long userId);

    @Query(nativeQuery = true, value = """
        select r.id, r.type, r.title, r.starts_at, r.ends_at, p.name as for_person, p.district, 
            ST_Distance(p.area, v.location) / 1000 as distance_km, 
            ST_Y(p.area::geometry) as lat, ST_X(p.area::geometry) as lng
        from help_request r
        join cared_person p on p.id = r.cared_person_id
        join volunteer_profile v on v.user_id = :volunteerId
        where r.status = 'open' and r.starts_at > now() 
            and ST_DWithin(p.area, v.location, :radiusMeters)
        order by r.starts_at""")
    List<NearbyRequest> findNearby(Long volunteerId, double radiusMeters);

    @Modifying
    @Query("""
        update HelpRequest r set r.volunteerId = :volunteerId, r.status = confirmed, r.updatedAt = :now
        where r.id = :id and r.status = open and r.startsAt > :now""")
    int accept(Long id, Long volunteerId, Instant now);
}
