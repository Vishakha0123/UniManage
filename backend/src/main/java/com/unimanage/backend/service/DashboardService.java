
package com.unimanage.backend.service;

import java.util.Map;

import com.unimanage.backend.dto.DashboardStats;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DashboardService {

    private final RestClient restClient;
    private final AdminService adminService;

    public DashboardService(
            @Value("${supabase.url}") String supabaseUrl,
            @Value("${supabase.anon-key}") String anonKey,
            AdminService adminService) {

        this.adminService = adminService;

        this.restClient = RestClient.builder()
                .baseUrl(supabaseUrl)
                .defaultHeader("apikey", anonKey)
                .build();
    }

    public DashboardStats getStats(String accessToken) {

        if (!adminService.isAdmin(accessToken)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator access required");
        }

        try {
            DashboardStats stats = restClient.post()
                    .uri("/rest/v1/rpc/get_dashboard_stats")
                    .headers(headers ->
                        headers.setBearerAuth(accessToken))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of())
                    .retrieve()
                    .body(DashboardStats.class);

            if (stats == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Empty dashboard response");
            }

            return stats;

        } catch (RestClientException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to retrieve dashboard statistics");
        }
    }
}
