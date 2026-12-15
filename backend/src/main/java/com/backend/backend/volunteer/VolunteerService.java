package com.backend.backend.volunteer;

import com.backend.backend.common.Geo;
import com.backend.backend.person.CaredPersonRepository;
import com.backend.backend.request.*;
import com.backend.backend.user.AppUserRepository;
import com.backend.backend.user.UserRef;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class VolunteerService {
    private static final int POINTS_PER_VISIT = 10;
    private final VolunteerProfileRepository volunteers;
    private final CaredPersonRepository persons;
    private final HelpRequestRepository requests;
    private final AppUserRepository users;

    VolunteerService(VolunteerProfileRepository volunteers, CaredPersonRepository persons,
                     HelpRequestRepository requests, AppUserRepository users) {
        this.volunteers = volunteers;
        this.persons = persons;
        this.requests = requests;
        this.users = users;
    }

    public VolunteerController.HelperDto helper(Long userId, Long helperId) {
        if (!users.isActiveVolunteer(helperId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        VolunteerProfile v = volunteers.findById(helperId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        Double nearest = persons.findEntitiesByCaregiver(userId).stream()
                .map(p -> Geo.km(p.getArea(), v.getLocation())).min(Double::compare).orElse(null);

        var availability = new EnumMap<Availability.Weekday, Set<Availability.DayPart>>(Availability.Weekday.class);
        for (var day : Availability.Weekday.values()) availability.put(day, EnumSet.noneOf(Availability.DayPart.class));
        v.getAvailability().forEach(a -> availability.get(a.weekday()).add(a.dayPart()));

        return new VolunteerController.HelperDto(helperId, UserRef.of(users.findById(helperId).orElseThrow()).name(), nearest,
                v.getDistrict(), v.getDescription(), new TreeSet<>(v.getHelpTypes()), availability);
    }

    /** Counts all visits that are over */
    public VolunteerController.StatsDto stats(Long volunteerId) {
        List<HelpRequest> done = requests.findByVolunteerIdAndStatusAndEndsAtBefore(volunteerId, RequestStatus.confirmed, Instant.now());
        var visits = new EnumMap<HelpType, Integer>(HelpType.class);
        for (var type : HelpType.values()) visits.put(type, 0);
        long minutes = 0;
        for (HelpRequest r : done) {
            visits.merge(r.getType(), 1, Integer::sum);
            minutes += Duration.between(r.getStartsAt(), r.getEndsAt()).toMinutes();
        }
        return new VolunteerController.StatsDto(done.size() * POINTS_PER_VISIT, visits, Math.round(minutes / 6.0) / 10.0);
    }
}
