package com.backend.backend.rating;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

/** Rating of a volunteer by the family after a visit */
@Entity
@Table(name = "rating")
public class Rating {
    public enum Good { punctual, friendly, patient, informed, listened }

    @Id private Long requestId;
    private Long createdBy;
    private int stars;
    private String comment;
    private boolean isPublic;
    private Instant createdAt = Instant.now();
    @ElementCollection
    @CollectionTable(name = "rating_good", joinColumns = @JoinColumn(name = "request_id"))
    @Column(name = "good")
    @Enumerated(EnumType.STRING)
    private Set<Good> good = new HashSet<>();

    protected Rating() {}

    public Rating(Long requestId, Long createdBy, int stars, String comment, boolean isPublic, Set<Good> good) {
        this.requestId = requestId;
        this.createdBy = createdBy;
        this.stars = stars;
        this.comment = comment;
        this.isPublic = isPublic;
        this.good.addAll(good);
    }

    public Long getRequestId() {
        return requestId;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public int getStars() {
        return stars;
    }

    public String getComment() {
        return comment;
    }

    public boolean isPublic() {
        return isPublic;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Set<Good> getGood() {
        return good;
    }
}
