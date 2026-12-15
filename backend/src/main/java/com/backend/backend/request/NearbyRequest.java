package com.backend.backend.request;

import java.time.Instant;

public interface NearbyRequest {
    Long getId();
    String getType();
    String getTitle();
    Instant getStartsAt();
    Instant getEndsAt();
    String getForPerson();
    String getDistrict();
    double getDistanceKm();
    double getLat();
    double getLng();
    Instant getCreatedAt();
    Instant getUpdatedAt();
}
