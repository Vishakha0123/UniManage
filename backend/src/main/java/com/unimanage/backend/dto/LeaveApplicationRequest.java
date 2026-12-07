
package com.unimanage.backend.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record LeaveApplicationRequest(

    @NotNull(message = "Leave date is required")
    LocalDate leaveDate,

    @NotBlank(message = "Duration is required")
    @Pattern(regexp = "Full Day|Half Day")
    String duration,

    @NotBlank(message = "Reason is required")
    @Size(min = 5, max = 500)
    String reason

) {}
