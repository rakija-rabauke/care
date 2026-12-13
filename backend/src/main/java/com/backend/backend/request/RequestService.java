package com.backend.backend.request;

import com.backend.backend.person.CaredPerson;
import com.backend.backend.person.CaredPersonRepository;
import com.backend.backend.person.CaregiverRepository;
import com.backend.backend.volunteer.VolunteerProfile;
import com.backend.backend.volunteer.VolunteerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class RequestService {
    private static final ZoneId ZONE = ZoneId.of("Europe/Vienna");
    private final HelpRequestRepository requests;
    private final CaredPersonRepository persons;
    private final CaregiverRepository caregivers;
    private final VolunteerProfileRepository volunteers;
    RequestService (HelpRequestRepository requests, CaredPersonRepository persons,
                    CaregiverRepository caregivers, VolunteerProfileRepository volunteers) {
        this.requests = requests;
        this.persons = persons;
        this.caregivers = caregivers;
        this.volunteers = volunteers;
    }

    public List<RequestDto> findMine(Long userId) {
        return requests.findVisibleTo(userId).stream().map(this::toDto).toList();
    }

    @Transactional
    public RequestDto create(Long userId, CreateRequestDto in) {
        if (!caregivers.existsByCaredPersonIdAndUserId(in.caredPersonId(), userId)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);

        Instant start = in.date().atTime(in.start()).atZone(ZONE).toInstant();
        Instant end = in.date().atTime(in.end()).atZone(ZONE).toInstant();
        boolean noDestination = in.destination() == null || in.destination().isBlank();

        if (!end.isAfter(start) || start.isBefore(Instant.now()) || (in.type() == HelpType.escort && noDestination)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }

        CaredPerson person = persons.findById(in.caredPersonId()).orElseThrow();
        return toDto(requests.save(new HelpRequest(person, userId, in.type(), in.title().strip(),
                in.note() == null ? "" : in.note().strip(), noDestination ? null : in.destination().strip(), start, end)));
    }

    public List<NearbyRequest> nearby(Long volunteerId, double radiusKm) {
        requireChecked(volunteerId);
        return requests.findNearby(volunteerId, Math.min(radiusKm, 50) * 1000);
    }

    @Transactional
    public void accept(Long volunteerId, Long requestId) {
        requireChecked(volunteerId);
        if (requests.accept(requestId, volunteerId, Instant.now()) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
    }

    private RequestDto toDto(HelpRequest r) {
        CaredPerson p = r.getCaredPerson();
        ZonedDateTime start = r.getStartsAt().atZone(ZONE);
        ZonedDateTime end = r.getEndsAt().atZone(ZONE);
        return new RequestDto(r.getId(), r.getType(), r.getTitle(), r.getNote(), r.getDestination(),
                start.toLocalDate(), start.toLocalTime(), end.toLocalTime(), p.getName(), p.getDistrict(),
                p.getAddress(), r.getVolunteerId(), displayStatus(r));
    }

    static String displayStatus(HelpRequest r) {
        Instant now = Instant.now();
        return switch (r.getStatus()) {
            case confirmed -> r.getEndsAt().isBefore(now) ? "done" : "confirmed";
            case open -> r.getStartsAt().isBefore(now.plus(Duration.ofHours(24))) ? "urgent" : "open";
            case cancelled -> "cancelled";
        };
    }

    private void requireChecked(Long volunteerId) {
        if (!volunteers.findById(volunteerId).map(VolunteerProfile::isChecked).orElse(false)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }
}
