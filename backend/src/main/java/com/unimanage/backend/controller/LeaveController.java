
package com.unimanage.backend.controller;

import java.util.List;

import com.unimanage.backend.dto.LeaveDto;
import com.unimanage.backend.dto.LeaveRequest;
import com.unimanage.backend.service.LeaveService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leaves")
public class LeaveController {

    private final LeaveService leaveService;

    public LeaveController(LeaveService leaveService) {
        this.leaveService = leaveService;
    }

    @GetMapping("/{type}")
    public List<LeaveDto> getLeaves(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String type,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {

        return leaveService.getLeaves(
                jwt.getTokenValue(), type, page, size);
    }

    @PostMapping("/{type}")
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveDto createLeave(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String type,
            @Valid @RequestBody LeaveRequest request) {

        return leaveService.createLeave(
                jwt.getTokenValue(), type, request);
    }

    @DeleteMapping("/{type}/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteLeave(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String type,
            @PathVariable Long id) {

        leaveService.deleteLeave(
                jwt.getTokenValue(), type, id);
    }
}
