package com.backend.backend.request;

import jakarta.validation.constraints.*;
import java.time.*;

public record CreateRequestDto(@NotNull Long caredPersonId,
                               @NotNull HelpType type,
                               @NotBlank @Size(max = 150) String title,
                               String note,
                               @Size(max = 255) String destination,
                               @NotNull LocalDate date,
                               @NotNull LocalTime start,
                               @NotNull LocalTime end) {}
