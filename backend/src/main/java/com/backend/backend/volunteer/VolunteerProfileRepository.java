package com.backend.backend.volunteer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface VolunteerProfileRepository extends JpaRepository<VolunteerProfile, Long> {
    interface Suggestion {
        Long getId();
        String getFullName();
        String getDistrict();
        double getDistanceKm();
    }

    /** Checked volunteers (see VolunteerProfile.isChecked) who offer this type of help, nearest first */
    @Query(nativeQuery = true, value = """
        select v.user_id as id, u.full_name, v.district,
            round((ST_Distance(p.area, v.location) / 1000)::numeric, 1)::float8 as distance_km
        from help_request r
        join cared_person p on p.id = r.cared_person_id
        join volunteer_help_type t on t.help_type = r.type
        join volunteer_profile v on v.user_id = t.user_id
        join app_user u on u.id = v.user_id
        where r.id = :requestId and v.id_checked_at is not null and v.training_completed_at is not null
            and ST_DWithin(p.area, v.location, :radiusMeters)
        order by ST_Distance(p.area, v.location)""")
    List<Suggestion> findSuggestions(Long requestId, double radiusMeters);
}
