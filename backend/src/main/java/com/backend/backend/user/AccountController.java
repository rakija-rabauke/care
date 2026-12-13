package com.backend.backend.user;

import com.backend.backend.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AccountController {
    public record RegisterDto(@NotBlank @Email String email, @NotNull @Size(min = 8, max = 96) String password,
                              @NotNull Role role, @NotBlank @Size(max = 255) String fullName) {}

    public record UserDto(Long id, String email, Role role, String fullName) {}

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    AccountController(AppUserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    UserDto register(@Valid @RequestBody RegisterDto in) {
        if (users.findByEmail(in.email()).isPresent()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return dto(users.save(new AppUser(in.email(), encoder.encode(in.password()), in.role(), in.fullName())));
    }

    @GetMapping("/me")
    UserDto me(@AuthenticationPrincipal CurrentUser me) {
        return dto(users.findById(me.id()).orElseThrow());
    }

    private UserDto dto(AppUser u) {
        return new UserDto(u.getId(), u.getEmail(), u.getRole(), u.getFullName());
    }
}
