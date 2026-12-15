package com.backend.backend.volunteer;

/** rating is null without reviews */
public record HelperSummary(Long id, String name, double distanceKm, String district, Double rating, int reviewCount) {}
