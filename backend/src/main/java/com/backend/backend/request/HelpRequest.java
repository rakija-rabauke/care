package com.backend.backend.request;

import com.backend.backend.person.CaredPerson;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "help_request")
public class HelpRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "cared_person_id") private CaredPerson caredPerson;
    private Long createdBy;
    private Long volunteerId;
    @Enumerated(EnumType.STRING) private HelpType type;
    private String title;
    private String note;
    private String destination;
    private Instant startsAt;
    private Instant endsAt;
    @Enumerated(EnumType.STRING) private RequestStatus status = RequestStatus.open;
    private Instant createdAt = Instant.now();
    private Instant updatedAt;

    protected HelpRequest() {}
    public HelpRequest(CaredPerson caredPerson, Long createdBy, HelpType type, String title, String note, String destination, Instant startsAt, Instant endsAt) {
        this.caredPerson = caredPerson;
        this.createdBy = createdBy;
        this.type = type;
        this.title = title;
        this.note = note;
        this.destination = destination;
        this.startsAt = startsAt;
        this.endsAt = endsAt;
    }

    public Long getId() {
        return id;
    }

    public CaredPerson getCaredPerson() {
        return caredPerson;
    }

    public Long getVolunteerId() {
        return volunteerId;
    }

    public HelpType getType() {
        return type;
    }

    public String getTitle() {
        return title;
    }

    public String getNote() {
        return note;
    }

    public String getDestination() {
        return destination;
    }

    public Instant getStartsAt() {
        return startsAt;
    }

    public Instant getEndsAt() {
        return endsAt;
    }

    public RequestStatus getStatus() {
        return status;
    }
}
