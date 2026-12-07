
package com.unimanage.backend.service;

import java.util.List;
import java.util.Map;

import com.unimanage.backend.dto.FeeStructure;
import com.unimanage.backend.dto.FeePayment;
import com.unimanage.backend.dto.FeeRequest;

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
public class FeeService {

    private final RestClient restClient;
    private final AdminService adminService;

    public FeeService(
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

    public List<FeeStructure> getFeeStructures(String token) {

        requireAdmin(token);

        try {

            List<FeeStructure> structures = restClient.get()
                    .uri(builder -> builder
                            .path("/rest/v1/fee")
                            .queryParam("select",
                                    "course,semester1,semester2,semester3,semester4,semester5,semester6,semester7,semester8")
                            .queryParam("order", "course.asc")
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<FeeStructure>>() {});

            if (structures == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Empty database response");
            }

            return structures;

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public List<FeePayment> getPayments(
            String token,
            String rollno,
            int page,
            int size) {

        requireAdmin(token);

        try {

            List<FeePayment> payments = restClient.get()
                    .uri(builder -> {

                        builder.path("/rest/v1/collegefee")
                                .queryParam("select",
                                        "id,rollno,course,branch,semester,total,paid_at")
                                .queryParam("order",
                                        "paid_at.desc.nullslast,id.desc")
                                .queryParam("limit", size)
                                .queryParam("offset",
                                        (long) page * size);

                        if (rollno != null && !rollno.isBlank()) {

                            return builder
                                    .queryParam("rollno", "{filter}")
                                    .build(Map.of(
                                            "filter",
                                            "eq." + rollno.trim()));
                        }

                        return builder.build();
                    })
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<FeePayment>>() {});

            if (payments == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Empty database response");
            }

            return payments;

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public void recordPayment(
            String token,
            FeeRequest request) {

        requireAdmin(token);

        Map<String, Object> payload = Map.of(
                "p_rollno", request.rollno().trim(),
                "p_semester", request.semester()
        );

        try {

            restClient.post()
                    .uri("/rest/v1/rpc/record_fee_payment")
                    .headers(h -> h.setBearerAuth(token))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();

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
                        "Duplicate payment or database conflict");
            }

            if (status == 400) {
                return new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid student, semester or fee information");
            }

            if (status == 401 || status == 403) {
                return new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Database access denied");
            }
        }

        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Unable to complete fee operation");
    }
}
