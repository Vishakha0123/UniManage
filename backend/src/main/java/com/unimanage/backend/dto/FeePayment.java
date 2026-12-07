
package com.unimanage.backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record FeePayment(
    Long id,
    String rollno,
    String course,
    String branch,
    String semester,
    BigDecimal total,
    OffsetDateTime paid_at
) {}
