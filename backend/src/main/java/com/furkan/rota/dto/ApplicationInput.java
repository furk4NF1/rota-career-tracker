package com.furkan.rota.dto;

import com.furkan.rota.model.Application.*;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record ApplicationInput(
    @NotBlank @Size(max=100) String company,
    @NotBlank @Size(max=120) String position,
    @NotNull JobType jobType,
    @NotNull WorkMode workMode,
    @NotNull @Size(max=100) String location,
    @NotNull Status status,
    @NotNull LocalDate appliedOn,
    LocalDateTime interviewAt,
    @NotNull @Size(max=1000) String link,
    @NotNull @Size(max=4000) String notes,
    @PositiveOrZero Long version,
    LocalDate followUpOn,
    @Size(max=240) String followUpNote,
    Boolean followUpDone
) {}
