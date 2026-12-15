package com.backend.backend.request;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface HelpRequestRepository extends JpaRepository<HelpRequest, Long> {
    /** Only relatives also get cancelled requests */
    @Query("""
        select r from HelpRequest r join fetch r.caredPerson p
        where ((p.userId = :userId or r.volunteerId = :userId) and r.status <> cancelled)
            or exists (select 1 from Caregiver c where c.caredPersonId = p.id and c.userId = :userId)
        order by r.startsAt""")
    List<HelpRequest> findVisibleTo(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from HelpRequest r where r.id = :id")
    Optional<HelpRequest> findForUpdate(Long id);

    List<HelpRequest> findByVolunteerIdAndStatusAndEndsAtBefore(Long volunteerId, RequestStatus status, Instant before);

    @Query(nativeQuery = true, value = """
        select r.id, r.type, r.title, r.starts_at, r.ends_at, p.name as for_person, p.district, 
            round((ST_Distance(p.area, v.location) / 1000)::numeric, 1)::float8 as distance_km, 
            ST_Y(p.area::geometry) as lat, ST_X(p.area::geometry) as lng, r.created_at, r.updated_at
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

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        select r from HelpRequest r 
        where (r.createdBy = :userId or r.caredPerson.userId = :userId)
            and r.status in (open, confirmed) and r.endsAt > :now""")
    List<HelpRequest> findActiveOfFamily(Long userId, Instant now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from HelpRequest r where r.volunteerId = :volunteerId and r.status = confirmed and r.endsAt > :now")
    List<HelpRequest> findActiveVisitsOf(Long volunteerId, Instant now);

    @Query("select r from HelpRequest r where :volunteerId member of r.invited and r.status = open")
    List<HelpRequest> findInvitationsOf(Long volunteerId);
}
