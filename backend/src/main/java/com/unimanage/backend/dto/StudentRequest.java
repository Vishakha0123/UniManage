
package com.unimanage.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.*;

public record StudentRequest(

    @NotBlank(message = "Roll number is required")
    @Size(max = 50)
    String rollno,

    @NotBlank(message = "Student name is required")
    @Size(max = 150)
    String name,

    @NotBlank(message = "Father's name is required")
    @Size(max = 150)
    String fname,

    @Past(message = "Date of birth must be in the past")
    LocalDate dob,

    @Size(max = 500)
    String address,

    @Pattern(
        regexp = "^$|^[0-9]{10}$",
        message = "Phone number must contain 10 digits"
    )
    String phone,

    @Email(message = "Invalid email address")
    @Size(max = 254)
    String email,

    @DecimalMin("0.0")
    @DecimalMax("100.0")
    BigDecimal class_x,

    @DecimalMin("0.0")
    @DecimalMax("100.0")
    BigDecimal class_xii,

    @NotBlank(message = "Course is required")
    @Size(max = 100)
    String course,

    @NotBlank(message = "Branch is required")
    @Size(max = 100)
    String branch

) {}
