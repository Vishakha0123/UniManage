
package com.unimanage.backend.dto;

import java.util.List;

public record ExamResult(
    String rollno,
    Integer semester,
    List<String> subjects,
    List<Integer> marks,
    Integer totalMarks,
    Double percentage
) {}
