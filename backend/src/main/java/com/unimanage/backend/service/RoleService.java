package com.unimanage.backend.service;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestClientException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.server.ResponseStatusException;
@Service
public class RoleService {
 private final RestClient client;
 public RoleService(@Value("${supabase.url}") String url,@Value("${supabase.anon-key}") String key){client=RestClient.builder().baseUrl(url).defaultHeader("apikey",key).build();}
 public Object rpc(String token,String name,Map<String,Object> args){
 try{return client.post().uri("/rest/v1/rpc/"+name).headers(h->h.setBearerAuth(token)).contentType(MediaType.APPLICATION_JSON).body(args).retrieve().body(Object.class);}
 catch(RestClientResponseException e){int code=e.getStatusCode().value();throw new ResponseStatusException(code==401?HttpStatus.UNAUTHORIZED:code==403?HttpStatus.FORBIDDEN:code==409?HttpStatus.CONFLICT:code==400?HttpStatus.BAD_REQUEST:HttpStatus.BAD_GATEWAY,"Request could not be completed. Check account details and permissions.");}
 catch(RestClientException e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Authentication service unavailable");}
 }
}
