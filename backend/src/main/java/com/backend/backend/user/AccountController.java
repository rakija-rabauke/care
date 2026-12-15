package com.backend.backend.user;

import com.backend.backend.security.CurrentUser;
import com.backend.backend.volunteer.VolunteerProfile;
import com.backend.backend.volunteer.VolunteerProfileRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.EnumSet;
import java.util.Optional;
import java.util.Set;

@RestController
@RequestMapping("/api")
public class AccountController {
    public record RegisterDto(@NotBlank @Email String email, @NotNull @Size(min = 8, max = 72) String password,
                              @NotNull Role role, @NotBlank @Size(max = 255) String fullName) {}

    /** approved: volunteers need checked documents before they see requests, all others are always approved */
    public record UserDto(Long id, String email, Role role, String fullName, boolean approved, boolean hasProfile) {}

    private final AppUserRepository users;
    private final AccountService accounts;
    private final VolunteerProfileRepository volunteers;

    private static final Set<Role> ALLOWED_USER_ROLES = EnumSet.of(Role.relative, Role.volunteer, Role.self);

    AccountController(AppUserRepository users, AccountService accounts, VolunteerProfileRepository volunteers) {
        this.users = users;
        this.accounts = accounts;
        this.volunteers = volunteers;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    UserDto register(@Valid @RequestBody RegisterDto in) {
        if (!ALLOWED_USER_ROLES.contains(in.role())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return dto(accounts.create(in.email(), in.password(), in.role(), in.fullName()));
    }

    @GetMapping("/me")
    UserDto me(@AuthenticationPrincipal CurrentUser me) {
        return dto(users.findById(me.id()).orElseThrow());
    }

    private UserDto dto(AppUser u) {
        Optional<VolunteerProfile> profile = volunteers.findById(u.getId());
        boolean approved = u.getRole() != Role.volunteer || profile.map(VolunteerProfile::isChecked).orElse(false);
        return new UserDto(u.getId(), u.getEmail(), u.getRole(), u.getFullName(), approved, profile.isPresent());
    }
}
