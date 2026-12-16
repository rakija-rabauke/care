package com.backend.backend.user;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

@Service
public class AccountService {
    private final AppUserRepository users;
    private final PasswordEncoder encoder;

    AccountService(AppUserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    public AppUser create(String email, String password, Role role, String fullname) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        else if (users.findByEmail(email).isPresent()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return users.save(new AppUser(email, encoder.encode(password), role, fullname));
    }
    
    public Optional<AppUser> findByLogin(String email, String password) {
        return users.findByEmail(email).filter(u -> encoder.matches(password, u.getPasswordHash()));
    }
}
