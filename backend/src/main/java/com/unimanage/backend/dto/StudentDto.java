
package com.unimanage.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record StudentDto(
    String rollno,
    String name,
    String fname,
    LocalDate dob,
    String address,
    String phone,
    String email,
    BigDecimal class_x,
    BigDecimal class_xii,
    String course,
    String branch
) {}
