
package com.unimanage.backend.controller;

import java.util.List;

import com.unimanage.backend.dto.FeeStructure;
import com.unimanage.backend.dto.FeePayment;
import com.unimanage.backend.dto.FeeRequest;
import com.unimanage.backend.service.FeeService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/fees")
public class FeeController {

    private final FeeService feeService;

    public FeeController(FeeService feeService) {
        this.feeService = feeService;
    }

    @GetMapping("/structures")
    public List<FeeStructure> getFeeStructures(
            @AuthenticationPrincipal Jwt jwt) {

        return feeService.getFeeStructures(
                jwt.getTokenValue());
    }

    @GetMapping("/payments")
    public List<FeePayment> getPayments(
            @AuthenticationPrincipal Jwt jwt,

            @RequestParam(required = false)
            String rollno,

            @RequestParam(defaultValue = "0")
            @Min(0) int page,

            @RequestParam(defaultValue = "20")
            @Min(1) @Max(100) int size) {

        return feeService.getPayments(
                jwt.getTokenValue(),
                rollno,
                page,
                size);
    }

    @PostMapping("/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public void recordPayment(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody FeeRequest request) {

        feeService.recordPayment(
                jwt.getTokenValue(),
                request);
    }
}
