
package com.unimanage.backend.dto;

import java.math.BigDecimal;

public record DashboardStats(
    long totalStudents,
    long totalFaculty,
    long studentLeaves,
    long facultyLeaves,
    long totalLeaves,
    BigDecimal totalFeesCollected,
    long totalFeePayments,
    long totalExamRecords
) {}
