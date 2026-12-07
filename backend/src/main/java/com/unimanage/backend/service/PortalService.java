
package com.unimanage.backend.service;

import java.util.Map;
import java.util.List;

import com.unimanage.backend.dto.LeaveApplicationRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PortalService {

    private final RestClient restClient;

    public PortalService(
            @Value("${supabase.url}") String supabaseUrl,
            @Value("${supabase.anon-key}") String anonKey) {

        this.restClient = RestClient.builder()
                .baseUrl(supabaseUrl)
                .defaultHeader("apikey", anonKey)
                .build();
    }

    private Object callRpc(
            String token,
            String function,
            Map<String, Object> parameters) {

        try {
            return restClient.post()
                    .uri("/rest/v1/rpc/" + function)
                    .headers(headers ->
                        headers.setBearerAuth(token))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(parameters)
                    .retrieve()
                    .body(Object.class);

        } catch (RestClientResponseException ex) {

            int status = ex.getStatusCode().value();

            if (status == 401) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authentication required");
            }

            if (status == 403) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You do not have permission");
            }

            if (status == 409) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A conflicting record already exists");
            }

            if (status == 400) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid request information");
            }

            if (status == 404) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Requested resource was not found");
            }

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to process portal request");

        } catch (RestClientException ex) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Portal service temporarily unavailable");
        }
    }

    public Object getStudentProfile(String token) {
        return callRpc(
                token,
                "get_student_profile",
                Map.of());
    }

    public Object getFacultyProfile(String token) {
        return callRpc(
                token,
                "get_faculty_profile",
                Map.of());
    }

    public Object getExamResults(String token) {
        return callRpc(
                token,
                "get_my_exam_results",
                Map.of());
    }

    public Object getFeeDetails(String token) {
        return callRpc(
                token,
                "get_my_fee_details",
                Map.of());
    }

    public Object getLeaves(String token) {
        return callRpc(
                token,
                "get_my_leaves",
                Map.of());
    }

    public Object applyForLeave(
            String token,
            LeaveApplicationRequest request) {

        return callRpc(
                token,
                "apply_for_leave",
                Map.of(
                    "p_leave_date",
                    request.leaveDate().toString(),

                    "p_duration",
                    request.duration(),

                    "p_reason",
                    request.reason().trim()
                ));
    }

    public Object reviewLeave(
            String token,
            String type,
            Long id,
            String status) {

        if (!List.of("student", "faculty").contains(type)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid leave type");
        }

        if (status == null ||
                !List.of("approved", "rejected").contains(status)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid leave status");
        }

        return callRpc(
                token,
                "review_leave",
                Map.of(
                    "p_type", type,
                    "p_id", id,
                    "p_status", status
                ));
    }
}
