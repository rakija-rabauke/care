package com.backend.backend.request;

import java.time.*;

public record RequestDto(Long id, HelpType type, String title, String note, String destination,
                         LocalDate date, LocalTime start, LocalTime end, String forPerson,
                         String district, String address, Long helperId, String status) {}
