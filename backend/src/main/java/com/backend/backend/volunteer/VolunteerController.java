package com.backend.backend.volunteer;

import com.backend.backend.request.HelpType;
import com.backend.backend.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class VolunteerController {
    /** distanceKm is null as long as the user has no cared person */
    public record HelperDto(Long id, String name, Double distanceKm, String district, String about, Set<HelpType> types,
                            Map<Availability.Weekday, Set<Availability.DayPart>> availability) {}

    public record StatsDto(int points, Map<HelpType, Integer> visits, double hours) {}

    private final VolunteerService service;
    VolunteerController(VolunteerService service) {
        this.service = service;
    }

    @GetMapping("/helpers/{id}")
    HelperDto helper(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        return service.helper(me.id(), id);
    }

    @GetMapping("/me/stats")
    StatsDto stats(@AuthenticationPrincipal CurrentUser me) {
        return service.stats(me.id());
    }
}
