package com.backend.backend.person;

import com.backend.backend.common.Geo;
import org.locationtech.jts.geom.Point;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Optional;

/** Finds the coordinates of an address with Nominatim (OpenStreetMap) */
@Component
public class Geocoder {
    private record Hit(double lat, double lon) {}

    private static final Duration TIMEOUT = Duration.ofSeconds(5);
    private final RestClient client;

    Geocoder(@Value("${care.geocoder.url}") String url) {
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(TIMEOUT).build());
        factory.setReadTimeout(TIMEOUT);
        // Nominatim rejects requests without an own User-Agent
        client = RestClient.builder().baseUrl(url).requestFactory(factory)
                .defaultHeader(HttpHeaders.USER_AGENT, "student-project-geocoder/1.0").build();
    }

    /** Approximate area around the address, empty if the address does not exist */
    public Optional<Point> findArea(String address) {
        try {
            List<Hit> hits = client.get()
                    .uri("/search?format=jsonv2&limit=1&countrycodes=at&q={address}", address)
                    .retrieve().body(new ParameterizedTypeReference<>() {});
            return hits == null ? Optional.empty() : hits.stream().findFirst().map(h -> Geo.blurred(h.lon(), h.lat()));
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "geocoder not available", e);
        }
    }
}
