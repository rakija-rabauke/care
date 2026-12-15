package com.backend.backend.user;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    public record CreateOrganisationDto(@NotBlank @Email String email,
                                        @NotNull @Size(min = 8, max = 72) String password,
                                        @NotBlank @Size(max = 255) String name) {}

    private final AccountService accounts;

    AdminController(AccountService accounts) {
        this.accounts = accounts;
    }

    @PostMapping("/organisations")
    @ResponseStatus(HttpStatus.CREATED)
    AccountController.UserDto createOrganisation(@Valid @RequestBody CreateOrganisationDto in) {
        AppUser u = accounts.create(in.email(), in.password(), Role.organisation, in.name());
        return new AccountController.UserDto(u.getId(), u.getEmail(), u.getRole(), u.getFullName(), true);
    }
}
