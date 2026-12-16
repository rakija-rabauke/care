package com.backend.backend.request;

import com.backend.backend.common.Geo;
import com.backend.backend.person.CaredPerson;
import com.backend.backend.person.CaredPersonRepository;
import com.backend.backend.person.CaregiverRepository;
import com.backend.backend.rating.RatingRepository;
import com.backend.backend.rating.Rating;
import com.backend.backend.rating.VisitReport;
import com.backend.backend.rating.VisitReportRepository;
import com.backend.backend.security.CurrentUser;
import com.backend.backend.user.*;
import com.backend.backend.volunteer.HelperSummary;
import com.backend.backend.volunteer.VolunteerProfile;
import com.backend.backend.volunteer.VolunteerProfileRepository;
import org.locationtech.jts.geom.Point;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class RequestService {
    private static final ZoneId ZONE = ZoneId.of("Europe/Vienna");
    private static final Duration ONE_DAY = Duration.ofHours(24);
    private static final double SUGGESTION_RADIUS_METERS = 2000;
    private final HelpRequestRepository requests;
    private final CaredPersonRepository persons;
    private final CaregiverRepository caregivers;
    private final VolunteerProfileRepository volunteers;
    private final AppUserRepository users;
    private final RatingRepository ratings;
    private final VisitReportRepository reports;
    RequestService (HelpRequestRepository requests, CaredPersonRepository persons,
                    CaregiverRepository caregivers, VolunteerProfileRepository volunteers, AppUserRepository users,
                    RatingRepository ratings, VisitReportRepository reports) {
        this.requests = requests;
        this.persons = persons;
        this.caregivers = caregivers;
        this.volunteers = volunteers;
        this.users = users;
        this.ratings = ratings;
        this.reports = reports;
    }

    public List<RequestDto> findMine(CurrentUser me) {
        return toDtos(requests.findVisibleTo(me.id()), me, true);
    }

    /** Volunteers also see open requests they have not accepted, but without the address */
    public RequestDto find(CurrentUser me, Long requestId) {
        HelpRequest r = requests.findById(requestId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        CaredPerson p = r.getCaredPerson();
        boolean involved = me.id().equals(r.getVolunteerId()) || me.id().equals(p.getUserId())
                || caregivers.existsByCaredPersonIdAndUserId(p.getId(), me.id());
        if (!involved && !(r.isAvailable() && isChecked(me.id()))) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return toDtos(List.of(r), me, involved).getFirst();
    }

    @Transactional
    public RequestDto create(CurrentUser me, CreateRequestDto in) {
        if (!caregivers.existsByCaredPersonIdAndUserId(in.caredPersonId(), me.id())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);

        Instant start = in.date().atTime(in.start()).atZone(ZONE).toInstant();
        Instant end = in.date().atTime(in.end()).atZone(ZONE).toInstant();
        boolean noDestination = in.destination() == null || in.destination().isBlank();

        if (!end.isAfter(start) || start.isBefore(Instant.now()) || (in.type() == HelpType.escort && noDestination)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }

        CaredPerson person = persons.findById(in.caredPersonId()).orElseThrow();
        HelpRequest saved = requests.save(new HelpRequest(person, me.id(), in.type(), in.title().strip(),
                in.note() == null ? "" : in.note().strip(), noDestination ? null : in.destination().strip(), start, end));
        return toDtos(List.of(saved), me, true).getFirst();
    }

    public List<HelperSummary> suggestions(Long userId, Long requestId) {
        requireOwn(userId, requests.findById(requestId));
        return volunteers.findSuggestions(requestId, SUGGESTION_RADIUS_METERS).stream()
                .map(s -> new HelperSummary(s.getId(), UserRef.shorten(s.getFullName()), s.getDistanceKm(), s.getDistrict(),
                        s.getRating(), s.getReviewCount()))
                .toList();
    }

    @Transactional
    public void invite(Long userId, Long requestId, Long helperId) {
        HelpRequest r = requireOwn(userId, requests.findForUpdate(requestId));
        if (!r.isAvailable()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        if (!isChecked(helperId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        r.invite(helperId);
    }

    @Transactional
    public void cancel(Long userId, Long requestId) {
        HelpRequest r = requireOwn(userId, requests.findForUpdate(requestId));
        if (r.getStatus() == RequestStatus.cancelled || r.getEndsAt().isBefore(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        r.cancel();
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

    /** Volunteers can cancel until 24 hours before the visit */
    @Transactional
    public void withdraw(Long volunteerId, Long requestId) {
        HelpRequest r = requests.findForUpdate(requestId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!volunteerId.equals(r.getVolunteerId())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (r.getStatus() != RequestStatus.confirmed || r.getStartsAt().isBefore(Instant.now().plus(ONE_DAY))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        r.reopen();
    }

    /** Cancels the requests of a blocked family and reopens the visits of a blocked volunteer */
    @Transactional
    public void releaseAll(Long userId) {
        for (HelpRequest r : requests.findActiveForUpdate(userId, Instant.now())) {
            if (userId.equals(r.getVolunteerId())) r.reopen();
            else r.cancel();
        }
        requests.deleteInvitations(userId);
    }

    /** Everything the database does not delete together with the account: requests, visits, ratings and persons */
    @Transactional
    public void deleteAll(Long userId) {
        ratings.deleteByAuthor(userId);
        requests.deleteByUser(userId);
        persons.deleteWithoutOtherCaregiver(userId);
        persons.disconnect(userId);
    }

    private List<RequestDto> toDtos(List<HelpRequest> list, CurrentUser me, boolean showAddress) {
        Set<Long> userIds = list.stream().flatMap(r -> Stream.of(r.getCreatedBy(), r.getVolunteerId()))
                .filter(Objects::nonNull).collect(Collectors.toSet());
        Map<Long, UserRef> people = users.findAllById(userIds).stream().map(UserRef::of)
                .collect(Collectors.toMap(UserRef::id, Function.identity()));
        Point location = me.role() == Role.volunteer ? volunteers.findById(me.id()).map(VolunteerProfile::getLocation).orElse(null) : null;
        List<Long> ids = list.stream().map(HelpRequest::getId).toList();
        Map<Long, VisitReport> reported = reports.findAllById(ids).stream().collect(Collectors.toMap(VisitReport::getRequestId, Function.identity()));
        Set<Long> rated = me.role() == Role.volunteer ? reported.keySet()
                : ratings.findAllById(ids).stream().map(Rating::getRequestId).collect(Collectors.toSet());
        return list.stream().map(r -> {
            CaredPerson p = r.getCaredPerson();
            ZonedDateTime start = r.getStartsAt().atZone(ZONE);
            ZonedDateTime end = r.getEndsAt().atZone(ZONE);
            return new RequestDto(r.getId(), r.getType(), r.getTitle(), r.getNote(), r.getDestination(),
                    start.toLocalDate(), start.toLocalTime(), end.toLocalTime(), p.getId(), p.getName(),
                    people.get(r.getCreatedBy()), p.getDistrict(), showAddress ? p.getAddress() : null,
                    location == null ? null : Geo.km(p.getArea(), location),
                    r.getVolunteerId() == null ? null : people.get(r.getVolunteerId()), displayStatus(r),
                    me.role() == Role.relative ? Set.copyOf(r.getInvited()) : Set.of(),
                    rated.contains(r.getId()), me.role() == Role.relative ? toDto(reported.get(r.getId())) : null, r.getCreatedAt(), r.getUpdatedAt());
        }).toList();
    }

    private static RequestDto.ReportDto toDto(VisitReport v) {
        return v == null ? null : new RequestDto.ReportDto(v.isTookPlace(), v.getMood(), v.getFood(), v.getComment());
    }

    static String displayStatus(HelpRequest r) {
        Instant now = Instant.now();
        return switch (r.getStatus()) {
            case confirmed -> r.getEndsAt().isBefore(now) ? "done" : "confirmed";
            case open -> r.isAvailable() && r.getStartsAt().isBefore(now.plus(ONE_DAY)) ? "urgent" : "open";
            case cancelled -> "cancelled";
        };
    }

    private void requireChecked(Long volunteerId) {
        if (!isChecked(volunteerId)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }

    private boolean isChecked(Long volunteerId) {
        return users.isActiveVolunteer(volunteerId);
    }

    private HelpRequest requireOwn(Long userId, Optional<HelpRequest> request) {
        HelpRequest r = request.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!caregivers.existsByCaredPersonIdAndUserId(r.getCaredPerson().getId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return r;
    }
}
