package com.backend.backend.support;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "support_message")
public class SupportMessage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private Long userId;
    private boolean fromTeam;
    private String text;
    private Instant sentAt = Instant.now();
    private Instant readAt;

    protected SupportMessage() {}

    public SupportMessage(Long userId, boolean fromTeam, String text) {
        this.userId = userId;
        this.fromTeam = fromTeam;
        this.text = text;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public boolean isFromTeam() {
        return fromTeam;
    }

    public String getText() {
        return text;
    }

    public Instant getSentAt() {
        return sentAt;
    }

    public Instant getReadAt() {
        return readAt;
    }
}
