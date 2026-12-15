package com.backend.backend.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    @Query("select u from AppUser u where lower(u.email) = lower(:email)") Optional<AppUser> findByEmail(String email);

    boolean existsByIdAndBlockedTrue(Long id);
}
