
package com.unimanage.backend.service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import com.unimanage.backend.dto.ExamRequest;
import com.unimanage.backend.dto.ExamResult;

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
public class ExamService {

    private final RestClient restClient;
    private final AdminService adminService;

    public ExamService(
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

    public void saveExam(
            String token,
            ExamRequest request) {

        requireAdmin(token);

        Map<String, Object> payload = Map.of(
                "p_rollno", request.rollno().trim(),
                "p_semester", request.semester(),
                "p_subjects", request.subjects(),
                "p_marks", request.marks()
        );

        try {

            restClient.post()
                    .uri("/rest/v1/rpc/save_exam_marks")
                    .headers(h -> h.setBearerAuth(token))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public List<ExamResult> getResults(
            String token,
            String rollno) {

        requireAdmin(token);

        try {

            List<Map<String, Object>> marksRows =
                    getRows(token, "marks", rollno);

            List<Map<String, Object>> subjectRows =
                    getRows(token, "subject", rollno);

            List<ExamResult> results = new ArrayList<>();

            for (Map<String, Object> row : marksRows) {

                Integer semester =
                        ((Number) row.get("semester")).intValue();

                Map<String, Object> subjectRow =
                        subjectRows.stream()
                                .filter(s ->
                                    ((Number) s.get("semester"))
                                        .intValue() == semester)
                                .findFirst()
                                .orElse(Map.of());

                List<String> subjects = Arrays.asList(
                        (String) subjectRow.get("subject1"),
                        (String) subjectRow.get("subject2"),
                        (String) subjectRow.get("subject3"),
                        (String) subjectRow.get("subject4"),
                        (String) subjectRow.get("subject5")
                );

                List<Integer> marks = Arrays.asList(
                        toInteger(row.get("marks1")),
                        toInteger(row.get("marks2")),
                        toInteger(row.get("marks3")),
                        toInteger(row.get("marks4")),
                        toInteger(row.get("marks5"))
                );

                boolean complete =
                        marks.stream().allMatch(m -> m != null)
                        && subjects.stream().allMatch(
                            s -> s != null && !s.isBlank());

                Integer total = complete
                        ? marks.stream()
                            .mapToInt(Integer::intValue)
                            .sum()
                        : null;

                Double percentage = total == null
                        ? null
                        : total / 5.0;

                results.add(new ExamResult(
                        rollno,
                        semester,
                        subjects,
                        marks,
                        total,
                        percentage
                ));
            }

            return results;

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    private List<Map<String, Object>> getRows(
            String token,
            String table,
            String rollno) {

        List<Map<String, Object>> rows =
                restClient.get()
                        .uri(builder -> builder
                                .path("/rest/v1/" + table)
                                .queryParam("rollno", "{filter}")
                                .queryParam("order", "semester.asc")
                                .build(Map.of(
                                    "filter", "eq." + rollno)))
                        .headers(h -> h.setBearerAuth(token))
                        .retrieve()
                        .body(new ParameterizedTypeReference<
                                List<Map<String, Object>>>() {});

        if (rows == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Empty database response");
        }

        return rows;
    }

    private Integer toInteger(Object value) {

        return value instanceof Number number
                ? number.intValue()
                : null;
    }

    private ResponseStatusException translateError(
            RestClientException ex) {

        if (ex instanceof RestClientResponseException response) {

            int status = response.getStatusCode().value();

            if (status == 409) {
                return new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Duplicate examination record or invalid student");
            }

            if (status == 400) {
                return new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid examination information");
            }

            if (status == 401 || status == 403) {
                return new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Database access denied");
            }
        }

        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Unable to complete examination operation");
    }
}
