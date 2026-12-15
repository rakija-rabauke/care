package com.backend.backend.request;

import com.backend.backend.user.UserRef;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.*;
import java.util.Set;

public record RequestDto(Long id, HelpType type, String title, String note, String destination, LocalDate date,
                         @JsonFormat(pattern = "HH:mm") LocalTime start, @JsonFormat(pattern = "HH:mm") LocalTime end,
                         Long caredPersonId, String forPerson, UserRef requester, String district, String address,
                         Double distanceKm, UserRef helper, String status, Set<Long> invited,
                         Instant createdAt, Instant updatedAt) {}
