
package com.unimanage.backend.controller;

import java.util.List;

import com.unimanage.backend.dto.StudentDto;
import com.unimanage.backend.dto.StudentRequest;
import com.unimanage.backend.service.StudentService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping
    public List<StudentDto> getStudents(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {

        return studentService.getStudents(
                jwt.getTokenValue(), page, size);
    }

    @GetMapping("/{rollno}")
    public StudentDto getStudent(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String rollno) {

        return studentService.getStudent(
                jwt.getTokenValue(), rollno);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StudentDto createStudent(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody StudentRequest request) {

        return studentService.createStudent(
                jwt.getTokenValue(), request);
    }

    @PutMapping("/{rollno}")
    public StudentDto updateStudent(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String rollno,
            @Valid @RequestBody StudentRequest request) {

        return studentService.updateStudent(
                jwt.getTokenValue(),
                rollno,
                request);
    }

    @DeleteMapping("/{rollno}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteStudent(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String rollno) {

        studentService.deleteStudent(
                jwt.getTokenValue(),
                rollno);
    }

}
