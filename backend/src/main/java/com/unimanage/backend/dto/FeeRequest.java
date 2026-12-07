
package com.unimanage.backend.dto;

import jakarta.validation.constraints.*;

public record FeeRequest(

    @NotBlank(message = "Roll number is required")
    @Size(max = 50)
    String rollno,

    @NotNull(message = "Semester is required")
    @Min(1)
    @Max(8)
    Integer semester

) {}
