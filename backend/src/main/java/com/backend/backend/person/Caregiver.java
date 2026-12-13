package com.backend.backend.person;

import jakarta.persistence.*;
import java.io.Serializable;

@Entity
@Table(name = "caregiver")
@IdClass(Caregiver.Key.class)
public class Caregiver {
    public record Key(Long caredPersonId, Long userId) implements Serializable {}
    @Id private Long caredPersonId;
    @Id private Long userId;
    @Enumerated(EnumType.STRING) private Relation relation;

    protected Caregiver() {}
    public Caregiver(Long caredPersonId, Long userId, Relation relation) {
        this.caredPersonId = caredPersonId;
        this.userId = userId;
        this.relation = relation;
    }
}
