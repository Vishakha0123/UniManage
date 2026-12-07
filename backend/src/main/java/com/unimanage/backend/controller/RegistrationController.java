package com.unimanage.backend.controller;
import com.unimanage.backend.dto.RegistrationRequest;
import com.unimanage.backend.service.RegistrationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/registrations")
public class RegistrationController {
 private final RegistrationService service;
 public RegistrationController(RegistrationService service){this.service=service;}
 public record Rejection(@NotBlank @Size(max=500) String reason){}
 @PostMapping public Object submit(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody RegistrationRequest request){return service.submit(jwt.getTokenValue(),request);}
 @GetMapping public Object list(@AuthenticationPrincipal Jwt jwt){return service.list(jwt.getTokenValue());}
 @PostMapping("/{id}/approve") public Object approve(@AuthenticationPrincipal Jwt jwt,@PathVariable long id){return service.approve(jwt.getTokenValue(),id);}
 @PostMapping("/{id}/reject") public Object reject(@AuthenticationPrincipal Jwt jwt,@PathVariable long id,@Valid @RequestBody Rejection request){return service.reject(jwt.getTokenValue(),id,request.reason());}
}
