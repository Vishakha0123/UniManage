package com.unimanage.backend.dto;

import java.time.LocalDate;

public record LeaveDto(
    Long id,
    String rollno,
    String empid,
    LocalDate leave_date,
    String duration,
    String reason,
    String status,
    String reviewed_at
) {}
