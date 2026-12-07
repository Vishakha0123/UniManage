
package com.unimanage.backend.dto;

import java.time.LocalDate;
import jakarta.validation.constraints.*;

public record LeaveRequest(

    @NotBlank(message = "Roll number or employee ID is required")
    @Size(max = 50)
    String personId,

    @NotNull(message = "Leave date is required")
    LocalDate leaveDate,

    @NotBlank(message = "Leave duration is required")
    @Pattern(regexp = "Full Day|Half Day")
    String duration

) {}
