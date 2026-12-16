package com.backend.backend.user;

import com.backend.backend.person.CaredPersonRepository;
import com.backend.backend.security.CurrentUser;
import com.backend.backend.volunteer.VolunteerProfileRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.EnumSet;
import java.util.Set;

@RestController
@RequestMapping("/api")
public class AccountController {
    public record RegisterDto(@NotBlank @Email String email, @NotNull @Size(min = 8, max = 72) String password,
                              @NotNull Role role, @NotBlank @Size(max = 255) String fullName) {}

    public record PhoneDto(@NotNull @Pattern(regexp = "|\\+?[0-9 /-]{4,39}") String phone) {}

    public record FamilyContactDto(String name, String phone) {}

    /**
     * approved: volunteers and organisations need the approval of an admin, all others are always approved.
     * familyContact: only for a person with dementia, null until a caregiver has connected the account.
     */
    public record UserDto(Long id, String email, Role role, String fullName, boolean approved, boolean hasProfile,
                          String phone, FamilyContactDto familyContact) {}

    private final AppUserRepository users;
    private final AccountService accounts;
    private final VolunteerProfileRepository volunteers;
    private final CaredPersonRepository persons;

    private static final Set<Role> ALLOWED_USER_ROLES = EnumSet.of(Role.relative, Role.volunteer, Role.self, Role.organisation);

    AccountController(AppUserRepository users, AccountService accounts, VolunteerProfileRepository volunteers,
                      CaredPersonRepository persons) {
        this.users = users;
        this.accounts = accounts;
        this.volunteers = volunteers;
        this.persons = persons;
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

    @PutMapping("/me/phone")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void savePhone(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody PhoneDto in) {
        users.findById(me.id()).orElseThrow().setPhone(in.phone().isEmpty() ? null : in.phone());
    }

    private UserDto dto(AppUser u) {
        FamilyContactDto family = u.getRole() != Role.self ? null : persons.findCaregiverOf(u.getId())
                .map(c -> new FamilyContactDto(UserRef.shorten(c.getFullName()), c.getPhone())).orElse(null);
        return new UserDto(u.getId(), u.getEmail(), u.getRole(), u.getFullName(), u.isApproved(), volunteers.existsById(u.getId()),
                u.getPhone(), family);
    }
}
