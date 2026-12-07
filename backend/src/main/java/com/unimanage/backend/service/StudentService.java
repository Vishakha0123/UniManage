
package com.unimanage.backend.service;

import java.util.List;

import com.unimanage.backend.dto.StudentDto;
import com.unimanage.backend.dto.StudentRequest;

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
public class StudentService {

    private static final String COLUMNS =
        "rollno,name,fname,dob,address,phone,email,"
        + "class_x,class_xii,course,branch";

    private final RestClient restClient;
    private final AdminService adminService;

    public StudentService(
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

    public List<StudentDto> getStudents(
            String token, int page, int size) {

        requireAdmin(token);

        try {
            List<StudentDto> students = restClient.get()
                    .uri(builder -> builder
                            .path("/rest/v1/student")
                            .queryParam("select", COLUMNS)
                            .queryParam("order", "name.asc,rollno.asc")
                            .queryParam("limit", size)
                            .queryParam("offset", (long) page * size)
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<StudentDto>>() {});

            if (students == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Empty database response");
            }

            return students;

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public StudentDto getStudent(
            String token, String rollno) {

        requireAdmin(token);

        try {
            List<StudentDto> students = restClient.get()
                    .uri(builder -> builder
                            .path("/rest/v1/student")
                            .queryParam("select", COLUMNS)
                            .queryParam("rollno", "eq." + rollno)
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<StudentDto>>() {});

            return requireOne(students);

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public StudentDto createStudent(
            String token, StudentRequest request) {

        requireAdmin(token);

        try {
            List<StudentDto> students = restClient.post()
                    .uri(builder -> builder
                            .path("/rest/v1/student")
                            .queryParam("select", COLUMNS)
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .header("Prefer", "return=representation")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<StudentDto>>() {});

            return requireOne(students);

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }


public StudentDto updateStudent(
        String token,
        String rollno,
        StudentRequest request) {

    requireAdmin(token);

    if (!rollno.equals(request.rollno())) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Roll number cannot be changed");
    }

    try {
        List<StudentDto> students = restClient.patch()
                .uri(builder -> builder
                        .path("/rest/v1/student")
                        .queryParam("rollno", "eq." + rollno)
                        .queryParam("select", COLUMNS)
                        .build())
                .headers(h -> h.setBearerAuth(token))
                .header("Prefer", "return=representation")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<StudentDto>>() {});

        return requireOne(students);

    } catch (RestClientException ex) {
        throw translateError(ex);
    }
}

public void deleteStudent(
        String token, String rollno) {

    requireAdmin(token);

    try {
        List<StudentDto> students = restClient.delete()
                .uri(builder -> builder
                        .path("/rest/v1/student")
                        .queryParam("rollno", "eq." + rollno)
                        .queryParam("select", COLUMNS)
                        .build())
                .headers(h -> h.setBearerAuth(token))
                .header("Prefer", "return=representation")
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<StudentDto>>() {});

        requireOne(students);

    } catch (RestClientResponseException ex) {

        if (ex.getStatusCode().value() == 409) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete student with associated records");
        }

        throw translateError(ex);

    } catch (RestClientException ex) {
        throw translateError(ex);
    }
}

    private StudentDto requireOne(List<StudentDto> students) {

        if (students == null || students.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Student not found");
        }

        if (students.size() != 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Multiple student records found");
        }

        return students.get(0);
    }

    private ResponseStatusException translateError(
            RestClientException ex) {

        if (ex instanceof RestClientResponseException response) {

            int status = response.getStatusCode().value();

            if (status == 409) {
                return new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Student already exists or database constraint conflict");
            }

            if (status == 401 || status == 403) {
                return new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Database access denied");
            }

            if (status == 400) {
                return new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid student information");
            }
        }

        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Unable to complete student database operation");
    }
}
