package com.backend.backend.person;

import com.backend.backend.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/cared-persons")
public class PersonController {
    public record CreatePersonDto(@NotBlank @Size(max = 120) String name, @NotNull Relation relation,
                                  @NotBlank @Size(max = 255) String address, @NotBlank @Size(max = 80) String district) {}

    private final PersonService service;
    PersonController(PersonService service) {
        this.service = service;
    }

    @GetMapping
    List<CaredPersonDto> mine(@AuthenticationPrincipal CurrentUser me) {
        return service.findMine(me.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    CaredPersonDto create(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody CreatePersonDto in) {
        return service.create(me.id(), in);
    }
}
