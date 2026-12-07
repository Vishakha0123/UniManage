
package com.unimanage.backend.dto;

import java.util.List;
import jakarta.validation.constraints.*;

public record ExamRequest(

    @NotBlank
    @Size(max = 50)
    String rollno,

    @NotNull
    @Min(1)
    @Max(8)
    Integer semester,

    @NotNull
    @Size(min = 5, max = 5)
    List<@NotBlank @Size(max = 150) String> subjects,

    @NotNull
    @Size(min = 5, max = 5)
    List<@NotNull @Min(0) @Max(100) Integer> marks

) {}
