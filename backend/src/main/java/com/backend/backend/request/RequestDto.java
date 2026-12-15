package com.backend.backend.request;

import com.backend.backend.rating.VisitReport;
import com.backend.backend.user.UserRef;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.*;
import java.util.Set;

public record RequestDto(Long id, HelpType type, String title, String note, String destination, LocalDate date,
                         @JsonFormat(pattern = "HH:mm") LocalTime start, @JsonFormat(pattern = "HH:mm") LocalTime end,
                         Long caredPersonId, String forPerson, UserRef requester, String district, String address,
                         Double distanceKm, UserRef helper, String status, Set<Long> invited,
                         boolean rated, ReportDto report,
                         Instant createdAt, Instant updatedAt) {
    /** What the volunteer tells the family after the visit */
    public record ReportDto(boolean tookPlace, VisitReport.Mood mood, VisitReport.Food food, String comment) {}
}
