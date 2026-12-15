package com.backend.backend.volunteer;

import com.backend.backend.rating.Rating;
import com.backend.backend.request.HelpType;
import com.backend.backend.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api")
public class VolunteerController {
    /** distanceKm is null as long as the user has no cared person */
    public record HelperDto(Long id, String name, Double distanceKm, String district, String about, Set<HelpType> types,
                            Map<Availability.Weekday, Set<Availability.DayPart>> availability,
                            Double rating, int reviewCount, List<ReviewDto> reviews) {}
    public record ReviewDto(String author, Instant createdAt, int stars, Set<Rating.Good> good, String text) {}
    /** The address is only needed for the first time or after moving. We only save the approximate location. */
    public record ProfileDto(@NotNull @Size(max = 2000) String about, @Size(max = 255) String address,
                             @NotBlank @Size(max = 80) String district, @NotEmpty Set<HelpType> types,
                             @NotNull Map<Availability.Weekday, Set<Availability.DayPart>> availability) {}

    public record StatsDto(int points, Map<HelpType, Integer> visits, double hours) {}

    private final VolunteerService service;
    VolunteerController(VolunteerService service) {
        this.service = service;
    }

    @GetMapping("/helpers/{id}")
    HelperDto helper(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        return service.helper(me.id(), id);
    }

    /** Empty if the profile does not exist yet */
    @GetMapping("/me/volunteer-profile")
    Optional<ProfileDto> profile(@AuthenticationPrincipal CurrentUser me) {
        return service.profile(me.id());
    }

    @PutMapping("/me/volunteer-profile")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void saveProfile(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody ProfileDto in) {
        service.saveProfile(me.id(), in);
    }

    @GetMapping("/me/stats")
    StatsDto stats(@AuthenticationPrincipal CurrentUser me) {
        return service.stats(me.id());
    }
}
