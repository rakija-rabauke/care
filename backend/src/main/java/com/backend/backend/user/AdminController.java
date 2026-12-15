package com.backend.backend.user;

import com.backend.backend.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    public record CreateOrganisationDto(@NotBlank @Email String email,
                                        @NotNull @Size(min = 8, max = 72) String password,
                                        @NotBlank @Size(max = 255) String name) {}
    /** district and about are null if a volunteer has not filled in the profile yet, and for all other roles */
    public record AdminUserDto(Long id, String email, Role role, String fullName, Instant createdAt, boolean blocked,
                               boolean approved, String district, String about) {}

    private final AccountService accounts;
    private final AdminService service;

    AdminController(AccountService accounts, AdminService service) {
        this.accounts = accounts;
        this.service = service;
    }

    @PostMapping("/organisations")
    @ResponseStatus(HttpStatus.CREATED)
    AccountController.UserDto createOrganisation(@Valid @RequestBody CreateOrganisationDto in) {
        AppUser u = accounts.create(in.email(), in.password(), Role.organisation, in.name());
        return new AccountController.UserDto(u.getId(), u.getEmail(), u.getRole(), u.getFullName(), true, false);
    }

    @GetMapping("/users")
    List<AdminUserDto> users() {
        return service.findUsers();
    }

    @PutMapping("/users/{id}/approval")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void approve(@PathVariable Long id) {
        service.approve(id);
    }

    @PutMapping("/users/{id}/block")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void block(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        service.block(me.id(), id);
    }

    @DeleteMapping("/users/{id}/block")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void unblock(@PathVariable Long id) {
        service.unblock(id);
    }
}
