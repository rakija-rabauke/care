package com.backend.backend.request;

import com.backend.backend.person.CaredPerson;
import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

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

    @ElementCollection
    @CollectionTable(name = "request_invitation", joinColumns = @JoinColumn(name = "request_id"))
    @Column(name = "volunteer_id")
    @BatchSize(size = 50)
    private Set<Long> invited = new HashSet<>();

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

    public Long getCreatedBy() {
        return createdBy;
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

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Set<Long> getInvited() {
        return invited;
    }

    /** Open and not started yet, so that volunteers can still accept it */
    public boolean isAvailable() {
        return status == RequestStatus.open && startsAt.isAfter(Instant.now());
    }

    public void invite(Long volunteerId) {
        invited.add(volunteerId);
    }

    /** The volunteer stays saved, so that both sides still see who wanted to come */
    public void cancel() {
        status = RequestStatus.cancelled;
        updatedAt = Instant.now();
    }

    /** The volunteer cannot come, somebody else can accept the request again */
    public void reopen() {
        invited.remove(volunteerId);
        volunteerId = null;
        status = RequestStatus.open;
        updatedAt = Instant.now();
    }

    public void uninvite(Long volunteerId) {
        invited.remove(volunteerId);
    }
}
