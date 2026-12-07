
package com.unimanage.backend.controller;

import java.util.List;

import com.unimanage.backend.dto.ExamRequest;
import com.unimanage.backend.dto.ExamResult;
import com.unimanage.backend.service.ExamService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/examinations")
public class ExamController {

    private final ExamService examService;

    public ExamController(ExamService examService) {
        this.examService = examService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public void saveExam(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ExamRequest request) {

        examService.saveExam(
                jwt.getTokenValue(), request);
    }

    @GetMapping("/{rollno}")
    public List<ExamResult> getResults(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String rollno) {

        return examService.getResults(
                jwt.getTokenValue(), rollno);
    }
}
