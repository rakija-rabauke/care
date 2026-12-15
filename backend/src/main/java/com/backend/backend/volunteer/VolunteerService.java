package com.backend.backend.volunteer;

import com.backend.backend.common.Geo;
import com.backend.backend.person.CaredPersonRepository;
import com.backend.backend.person.Geocoder;
import com.backend.backend.rating.Rating;
import com.backend.backend.rating.RatingRepository;
import com.backend.backend.request.*;
import com.backend.backend.user.AppUser;
import com.backend.backend.user.AppUserRepository;
import com.backend.backend.user.UserRef;
import org.locationtech.jts.geom.Point;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class VolunteerService {
    private static final int POINTS_PER_VISIT = 10;
    private final VolunteerProfileRepository volunteers;
    private final CaredPersonRepository persons;
    private final HelpRequestRepository requests;
    private final AppUserRepository users;
    private final RatingRepository ratings;
    private final Geocoder geocoder;
    private final TransactionTemplate transaction;

    VolunteerService(VolunteerProfileRepository volunteers, CaredPersonRepository persons,
                     HelpRequestRepository requests, AppUserRepository users, RatingRepository ratings,
                     Geocoder geocoder, TransactionTemplate transaction) {
        this.volunteers = volunteers;
        this.persons = persons;
        this.requests = requests;
        this.users = users;
        this.ratings = ratings;
        this.geocoder = geocoder;
        this.transaction = transaction;
    }

    public VolunteerController.HelperDto helper(Long userId, Long helperId) {
        if (!users.isActiveVolunteer(helperId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        VolunteerProfile v = volunteers.findById(helperId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        AppUser user = users.findById(helperId).filter(u -> !u.isBlocked()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        Double nearest = persons.findEntitiesByCaregiver(userId).stream()
                .map(p -> Geo.km(p.getArea(), v.getLocation())).min(Double::compare).orElse(null);

        List<Rating> received = ratings.findByVolunteer(helperId);
        OptionalDouble average = received.stream().mapToInt(Rating::getStars).average();
        return new VolunteerController.HelperDto(helperId, UserRef.of(user).name(), nearest,
                v.getDistrict(), v.getDescription(), new TreeSet<>(v.getHelpTypes()), byDay(v),
                average.isPresent() ? Math.round(average.getAsDouble() * 10) / 10.0 : null, received.size(), publicReviews(received));
    }

    private List<VolunteerController.ReviewDto> publicReviews(List<Rating> received) {
        List<Rating> shown = received.stream().filter(Rating::isPublic).toList();
        Map<Long, AppUser> authors = users.findAllById(shown.stream().map(Rating::getCreatedBy).distinct().toList()).stream()
                .collect(Collectors.toMap(AppUser::getId, Function.identity()));
        return shown.stream().map(g -> new VolunteerController.ReviewDto(UserRef.of(authors.get(g.getCreatedBy())).name(),
                g.getCreatedAt(), g.getStars(), new TreeSet<>(g.getGood()), g.getComment())).toList();
    }

    private static Map<Availability.Weekday, Set<Availability.DayPart>> byDay(VolunteerProfile v) {
        var availability = new EnumMap<Availability.Weekday, Set<Availability.DayPart>>(Availability.Weekday.class);
        for (var day : Availability.Weekday.values()) availability.put(day, EnumSet.noneOf(Availability.DayPart.class));
        v.getAvailability().forEach(a -> availability.get(a.weekday()).add(a.dayPart()));
        return availability;
    }

    public Optional<VolunteerController.ProfileDto> profile(Long userId) {
        return volunteers.findById(userId).map(v -> new VolunteerController.ProfileDto(v.getDescription(), null, v.getDistrict(),
                new TreeSet<>(v.getHelpTypes()), byDay(v)));
    }

    /** Without a transaction at first, so that no database connection waits for the geocoder */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public void saveProfile(Long userId, VolunteerController.ProfileDto in) {
        boolean noAddress = in.address() == null || in.address().isBlank();
        Point location = noAddress ? null : geocoder.findArea(in.address()).orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST));
        Set<Availability> availability = in.availability().entrySet().stream()
                .flatMap(day -> day.getValue().stream().map(part -> new Availability(day.getKey(), part))).collect(Collectors.toSet());
        transaction.executeWithoutResult(status -> {
            VolunteerProfile v = volunteers.findById(userId).orElseGet(() -> {
                if (location == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                return new VolunteerProfile(userId, in.district().strip(), location);
            });
            v.update(in.about().strip(), in.district().strip(), location, in.types(), availability);
            volunteers.save(v);
        });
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
