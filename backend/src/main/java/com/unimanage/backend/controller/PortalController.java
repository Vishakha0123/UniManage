
package com.unimanage.backend.controller;

import java.util.Map;

import jakarta.validation.Valid;

import com.unimanage.backend.dto.LeaveApplicationRequest;
import com.unimanage.backend.service.PortalService;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/portal")
public class PortalController {

    private final PortalService portalService;

    public PortalController(PortalService portalService) {
        this.portalService = portalService;
    }

    @GetMapping("/student/profile")
    public Object getStudentProfile(
            @AuthenticationPrincipal Jwt jwt) {

        return portalService.getStudentProfile(
                jwt.getTokenValue());
    }

    @GetMapping("/faculty/profile")
    public Object getFacultyProfile(
            @AuthenticationPrincipal Jwt jwt) {

        return portalService.getFacultyProfile(
                jwt.getTokenValue());
    }

    @GetMapping("/student/examinations")
    public Object getExamResults(
            @AuthenticationPrincipal Jwt jwt) {

        return portalService.getExamResults(
                jwt.getTokenValue());
    }

    @GetMapping("/student/fees")
    public Object getFeeDetails(
            @AuthenticationPrincipal Jwt jwt) {

        return portalService.getFeeDetails(
                jwt.getTokenValue());
    }

    @GetMapping("/leaves")
    public Object getLeaves(
            @AuthenticationPrincipal Jwt jwt) {

        return portalService.getLeaves(
                jwt.getTokenValue());
    }

    @PostMapping("/leaves")
    @ResponseStatus(HttpStatus.CREATED)
    public Object applyForLeave(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody
            LeaveApplicationRequest request) {

        return portalService.applyForLeave(
                jwt.getTokenValue(),
                request);
    }

    @PatchMapping("/leaves/{type}/{id}/review")
    public Object reviewLeave(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String type,
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {

        return portalService.reviewLeave(
                jwt.getTokenValue(),
                type,
                id,
                request.get("status"));
    }
}
