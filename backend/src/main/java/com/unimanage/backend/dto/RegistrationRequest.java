package com.unimanage.backend.dto;
import jakarta.validation.constraints.*;
public record RegistrationRequest(@NotBlank @Size(max=150) String fullName,@NotBlank @Pattern(regexp="student|teacher") String role,@NotBlank @Size(max=50) String personId) {}
