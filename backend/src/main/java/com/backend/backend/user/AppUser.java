package com.backend.backend.user;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "app_user")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String email;
    private String passwordHash;
    @Enumerated(EnumType.STRING) private Role role;
    private String fullName;
    private String phone;
    private Instant createdAt = Instant.now();
    private boolean emailReminder = true;
    private boolean smsReminder = true;
    private boolean emailMessages = false;
    private Instant approvedAt;
    private boolean blocked = false;

    protected AppUser() {}
    public AppUser(String email, String passwordHash, Role role, String fullName) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.fullName = fullName;
        this.approvedAt = needsApproval(role) ? null : createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Role getRole() {
        return role;
    }

    public String getFullName() {
        return fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public void approve() {
        if (approvedAt == null) approvedAt = Instant.now();
    }

    public void block() {
        blocked = true;
    }

    public void unblock() {
        blocked = false;
    }

    public boolean isApproved() {
        return !needsApproval(role) || approvedAt != null;
    }

    public boolean isBlocked() {
        return blocked;
    }

    public static boolean needsApproval(Role role) {
        return role == Role.volunteer || role == Role.organisation;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
