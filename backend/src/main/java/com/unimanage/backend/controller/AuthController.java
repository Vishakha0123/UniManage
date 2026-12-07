package com.unimanage.backend.controller;
import java.util.Map;
import java.util.LinkedHashMap;
import com.unimanage.backend.service.RoleService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/auth")
public class AuthController {
 private final RoleService roles;
 public AuthController(RoleService roles){this.roles=roles;}
 @GetMapping("/me") public Map<String,Object> me(@AuthenticationPrincipal Jwt jwt){
 Object profile=roles.rpc(jwt.getTokenValue(),"get_my_profile",Map.of());
 Map<String,Object> result=new LinkedHashMap<>();result.put("authenticated",true);result.put("userId",jwt.getSubject());result.put("email",jwt.getClaimAsString("email"));result.put("profile",profile);
 if(profile instanceof Map<?,?> p){result.put("role",p.get("role"));result.put("account_status",p.get("account_status"));}return result;
 }
}
