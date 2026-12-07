
package com.unimanage.backend.service;

import java.util.List;

import com.unimanage.backend.dto.FacultyDto;
import com.unimanage.backend.dto.FacultyRequest;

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
public class FacultyService {

    private static final String COLUMNS =
        "empid,name,fname,dob,address,phone,email,"
        + "class_x,class_xii,education,department";

    private final RestClient restClient;
    private final AdminService adminService;

    public FacultyService(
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

    public List<FacultyDto> getFacultyList(
            String token, int page, int size) {

        requireAdmin(token);

        try {
            List<FacultyDto> facultyList = restClient.get()
                    .uri(builder -> builder
                            .path("/rest/v1/teacher")
                            .queryParam("select", COLUMNS)
                            .queryParam("order", "name.asc,empid.asc")
                            .queryParam("limit", size)
                            .queryParam("offset", (long) page * size)
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<FacultyDto>>() {});

            if (facultyList == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Empty database response");
            }

            return facultyList;

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public FacultyDto getFaculty(
            String token, String empid) {

        requireAdmin(token);

        try {
            List<FacultyDto> facultyList = restClient.get()
                    .uri(builder -> builder
                            .path("/rest/v1/teacher")
                            .queryParam("select", COLUMNS)
                            .queryParam("empid", "eq." + empid)
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<FacultyDto>>() {});

            return requireOne(facultyList);

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }

    public FacultyDto createFaculty(
            String token, FacultyRequest request) {

        requireAdmin(token);

        try {
            List<FacultyDto> facultyList = restClient.post()
                    .uri(builder -> builder
                            .path("/rest/v1/teacher")
                            .queryParam("select", COLUMNS)
                            .build())
                    .headers(h -> h.setBearerAuth(token))
                    .header("Prefer", "return=representation")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(new ParameterizedTypeReference<
                            List<FacultyDto>>() {});

            return requireOne(facultyList);

        } catch (RestClientException ex) {
            throw translateError(ex);
        }
    }


public FacultyDto updateFaculty(
        String token,
        String empid,
        FacultyRequest request) {

    requireAdmin(token);

    if (!empid.equals(request.empid())) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Employee ID cannot be changed");
    }

    try {
        List<FacultyDto> facultyList = restClient.patch()
                .uri(builder -> builder
                        .path("/rest/v1/teacher")
                        .queryParam("empid", "eq." + empid)
                        .queryParam("select", COLUMNS)
                        .build())
                .headers(h -> h.setBearerAuth(token))
                .header("Prefer", "return=representation")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<FacultyDto>>() {});

        return requireOne(facultyList);

    } catch (RestClientException ex) {
        throw translateError(ex);
    }
}

public void deleteFaculty(
        String token, String empid) {

    requireAdmin(token);

    try {
        List<FacultyDto> facultyList = restClient.delete()
                .uri(builder -> builder
                        .path("/rest/v1/teacher")
                        .queryParam("empid", "eq." + empid)
                        .queryParam("select", COLUMNS)
                        .build())
                .headers(h -> h.setBearerAuth(token))
                .header("Prefer", "return=representation")
                .retrieve()
                .body(new ParameterizedTypeReference<
                        List<FacultyDto>>() {});

        requireOne(facultyList);

    } catch (RestClientResponseException ex) {

        if (ex.getStatusCode().value() == 409) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete faculty with associated records");
        }

        throw translateError(ex);

    } catch (RestClientException ex) {
        throw translateError(ex);
    }
}

    private FacultyDto requireOne(List<FacultyDto> facultyList) {

        if (facultyList == null || facultyList.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Faculty not found");
        }

        if (facultyList.size() != 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Multiple faculty records found");
        }

        return facultyList.get(0);
    }

    private ResponseStatusException translateError(
            RestClientException ex) {

        if (ex instanceof RestClientResponseException response) {

            int status = response.getStatusCode().value();

            if (status == 409) {
                return new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Faculty already exists or database constraint conflict");
            }

            if (status == 401 || status == 403) {
                return new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Database access denied");
            }

            if (status == 400) {
                return new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid faculty information");
            }
        }

        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Unable to complete faculty database operation");
    }
}


