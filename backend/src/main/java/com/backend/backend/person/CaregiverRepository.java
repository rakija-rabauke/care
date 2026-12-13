package com.backend.backend.person;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CaregiverRepository extends JpaRepository<Caregiver, Caregiver.Key> {
    boolean existsByCaredPersonIdAndUserId(Long caredPersonId, Long userId);
}
