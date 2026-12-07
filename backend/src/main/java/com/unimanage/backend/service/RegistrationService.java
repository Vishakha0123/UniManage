package com.unimanage.backend.service;
import java.util.Map;
import com.unimanage.backend.dto.RegistrationRequest;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
@Service public class RegistrationService {
 private final RoleService roles; private final AdminService admins;
 public RegistrationService(RoleService roles,AdminService admins){this.roles=roles;this.admins=admins;}
 private void admin(String token){if(!admins.isAdmin(token))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Administrator access required");}
 public Object submit(String token,RegistrationRequest r){return roles.rpc(token,"submit_registration",Map.of("p_full_name",r.fullName(),"p_role",r.role(),"p_person_id",r.personId()));}
 public Object list(String token){admin(token);return roles.rpc(token,"get_registration_requests",Map.of());}
 public Object approve(String token,long id){admin(token);return roles.rpc(token,"approve_registration",Map.of("p_request_id",id));}
 public Object reject(String token,long id,String reason){admin(token);return roles.rpc(token,"reject_registration",Map.of("p_request_id",id,"p_reason",reason));}
}
