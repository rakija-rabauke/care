package com.backend.backend.volunteer;

import com.backend.backend.request.HelpType;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.locationtech.jts.geom.Point;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "volunteer_profile")
public class VolunteerProfile {
    @Id private Long userId;
    private String description = "";
    private String district;
    @JdbcTypeCode(SqlTypes.GEOGRAPHY) private Point location;
    private Instant idCheckedAt;
    private Instant policeCheckedAt;
    private Instant trainingCompletedAt;

    @ElementCollection
    @CollectionTable(name = "volunteer_help_type", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "help_type")
    @Enumerated(EnumType.STRING)
    private Set<HelpType> helpTypes = new HashSet<>();

    @ElementCollection
    @CollectionTable(name = "volunteer_availability", joinColumns = @JoinColumn(name = "user_id"))
    private Set<Availability> availability = new HashSet<>();

    protected VolunteerProfile() {}
    public VolunteerProfile(Long userId, String district, Point location) {
        this.userId = userId;
        this.district = district;
        this.location = location;
    }

    /** location is null if the address has not changed */
    public void update(String description, String district, Point location, Set<HelpType> helpTypes, Set<Availability> availability) {
        this.description = description;
        this.district = district;
        if (location != null) this.location = location;
        this.helpTypes.retainAll(helpTypes);
        this.helpTypes.addAll(helpTypes);
        this.availability.retainAll(availability);
        this.availability.addAll(availability);
    }

    public Long getUserId() {
        return userId;
    }

    public boolean isChecked() {
        return idCheckedAt != null && /* policeCheckedAt != null && */ trainingCompletedAt != null;
    }

    public void markChecked(Instant at) {
        idCheckedAt = /* policeCheckedAt = */ trainingCompletedAt = at;
    }

    public String getDescription() {
        return description;
    }

    public String getDistrict() {
        return district;
    }

    public Point getLocation() {
        return location;
    }

    public Set<HelpType> getHelpTypes() {
        return helpTypes;
    }

    public Set<Availability> getAvailability() {
        return availability;
    }
}
