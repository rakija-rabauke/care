package com.backend.backend.rating;

import com.backend.backend.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

@RestController
@RequestMapping("/api/requests/{id}")
public class RatingController {
    public record RatingDto(@NotNull @Min(1) @Max(5) Integer stars, @NotNull Set<Rating.Good> good,
                            @NotNull @Size(max = 2000) String comment, boolean isPublic) {}
    /** mood and food are null if the volunteer cannot say it */
    public record ReportDto(boolean tookPlace, @NotNull @Min(1) @Max(5) Integer stars, VisitReport.Mood mood,
                            VisitReport.Food food, @NotNull @Size(max = 2000) String comment) {}

    private final RatingService service;

    RatingController(RatingService service) {
        this.service = service;
    }

    @PostMapping("/rating")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void rate(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id, @Valid @RequestBody RatingDto in) {
        service.rate(me.id(), id, in);
    }

    @PostMapping("/report")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void report(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id, @Valid @RequestBody ReportDto in) {
        service.report(me.id(), id, in);
    }
}
