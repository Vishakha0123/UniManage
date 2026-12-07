package com.unimanage.backend.service;

import java.util.List;
import java.util.Map;

import com.unimanage.backend.dto.LeaveDto;
import com.unimanage.backend.dto.LeaveRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LeaveService {

    private final RestClient restClient;
    private final AdminService adminService;

    public LeaveService(
            @Value("${supabase.url}") String supabaseUrl,
            @Value("${supabase.anon-key}") String anonKey,
            AdminService adminService) {

        this.adminService = adminService;

        this.restClient = RestClient.builder()
                .baseUrl(supabaseUrl)
                .defaultHeader("apikey", anonKey)
                .build();
    }

    private void requireAdmin(String token) {
        if (!adminService.isAdmin(token)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator access required");
        }
    }

    private String getTable(String type) {
        return switch (type) {
            case "student" -> "studentleave";
            case "faculty" -> "teacherleave";
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid leave type");
        };
    }

    private String getIdColumn(String type) {
        return type.equals("student") ? "rollno" : "empid";
    }

    public List<LeaveDto> getLeaves(
            String token,
            String type,
            int page,
            int size) {

        requireAdmin(token);

        String table = getTable(type);
        String idColumn = getIdColumn(type);

        try {
            List<LeaveDto> leaves = restClient.get()
                    .uri(builder -> builder
                            .path("/rest/v1/" + table)
                            .queryParam("select",
                                    "id," + idColumn + ",leave_date,duration,reason,status,reviewed_at")
                            .queryParam("order", "leave_date.desc.nullslast,id.desc")
                            .queryParam("limit", size)
                            .queryParam("offset", (long) page * size)
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<LeaveDto>>() {});

            if (leaves == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Empty database response");
            }

            return leaves;

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public LeaveDto createLeave(
            String token,
            String type,
            LeaveRequest request) {

        requireAdmin(token);

        String table = getTable(type);
        String idColumn = getIdColumn(type);

        Map<String, Object> payload = Map.of(
                idColumn, request.personId().trim(),
                "leave_date", request.leaveDate().toString(),
                "duration", request.duration()
        );

        try {
            List<LeaveDto> leaves = restClient.post()
                    .uri(builder -> builder
                            .path("/rest/v1/" + table)
                            .queryParam("select",
                                    "id," + idColumn + ",leave_date,duration,reason,status,reviewed_at")
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .header("Prefer", "return=representation")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<LeaveDto>>() {});

            if (leaves == null || leaves.size() != 1) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Unable to confirm leave registration");
            }

            return leaves.get(0);

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public void deleteLeave(
            String token,
            String type,
            Long id) {

        requireAdmin(token);

        String table = getTable(type);

        try {
            List<LeaveDto> leaves = restClient.delete()
                    .uri(builder -> builder
                            .path("/rest/v1/" + table)
                            .queryParam("id", "eq." + id)
                            .queryParam("select", "id")
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .header("Prefer", "return=representation")
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<LeaveDto>>() {});

            if (leaves == null || leaves.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Leave record not found");
            }

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    private ResponseStatusException translateError(
            RestClientException ex) {

        if (ex instanceof RestClientResponseException response) {

            int status = response.getStatusCode().value();

            if (status == 409) {
                return new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Invalid student or faculty ID, or database conflict");
            }

            if (status == 401 || status == 403) {
                return new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Database access denied");
            }

            if (status == 400) {
                return new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid leave information");
            }
        }

        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Unable to complete leave operation");
    }
}
