package com.backend.backend.rating;

import jakarta.persistence.*;

import java.time.Instant;

/** Report of the volunteer for the family after a visit */
@Entity
@Table(name = "visit_report")
public class VisitReport {
    public enum Mood { good, mixed, bad }
    public enum Food { enough, little, nothing }

    @Id private Long requestId;
    private boolean tookPlace;
    private int stars;
    @Enumerated(EnumType.STRING) private Mood mood;
    @Enumerated(EnumType.STRING) private Food food;
    private String comment;
    private Instant createdAt = Instant.now();

    protected VisitReport() {}

    public VisitReport(Long requestId, boolean tookPlace, int stars, Mood mood, Food food, String comment) {
        this.requestId = requestId;
        this.tookPlace = tookPlace;
        this.stars = stars;
        this.mood = mood;
        this.food = food;
        this.comment = comment;
    }

    public Long getRequestId() {
        return requestId;
    }

    public boolean isTookPlace() {
        return tookPlace;
    }

    public Mood getMood() {
        return mood;
    }

    public Food getFood() {
        return food;
    }

    public String getComment() {
        return comment;
    }
}
