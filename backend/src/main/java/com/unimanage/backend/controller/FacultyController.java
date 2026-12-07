
package com.unimanage.backend.controller;

import java.util.List;

import com.unimanage.backend.dto.FacultyDto;
import com.unimanage.backend.dto.FacultyRequest;
import com.unimanage.backend.service.FacultyService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/faculty")
public class FacultyController {

    private final FacultyService facultyService;

    public FacultyController(FacultyService facultyService) {
        this.facultyService = facultyService;
    }

    @GetMapping
    public List<FacultyDto> getFacultyList(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {

        return facultyService.getFacultyList(
                jwt.getTokenValue(), page, size);
    }

    @GetMapping("/{empid}")
    public FacultyDto getFaculty(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String empid) {

        return facultyService.getFaculty(
                jwt.getTokenValue(), empid);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FacultyDto createFaculty(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody FacultyRequest request) {

        return facultyService.createFaculty(
                jwt.getTokenValue(), request);
    }

    @PutMapping("/{empid}")
    public FacultyDto updateFaculty(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String empid,
            @Valid @RequestBody FacultyRequest request) {

        return facultyService.updateFaculty(
                jwt.getTokenValue(),
                empid,
                request);
    }

    @DeleteMapping("/{empid}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFaculty(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String empid) {

        facultyService.deleteFaculty(
                jwt.getTokenValue(),
                empid);
    }

}


