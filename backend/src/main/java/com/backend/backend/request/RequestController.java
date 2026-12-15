package com.backend.backend.request;

import com.backend.backend.security.CurrentUser;
import com.backend.backend.volunteer.HelperSummary;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
public class RequestController {
    private final RequestService service;
    RequestController(RequestService service) {
        this.service = service;
    }

    @GetMapping("/requests")
    List<RequestDto> mine(@AuthenticationPrincipal CurrentUser me) {
        return service.findMine(me);
    }

    @GetMapping("/requests/{id}")
    RequestDto one(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        return service.find(me, id);
    }

    @PostMapping("/requests")
    @ResponseStatus(HttpStatus.CREATED)
    RequestDto create(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody CreateRequestDto in) {
        return service.create(me, in);
    }

    @GetMapping("/requests/{id}/suggestions")
    List<HelperSummary> suggestions(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        return service.suggestions(me.id(), id);
    }

    @PutMapping("/requests/{id}/invitations/{helperId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void invite(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id, @PathVariable Long helperId) {
        service.invite(me.id(), id, helperId);
    }

    @PostMapping("/requests/{id}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        service.cancel(me.id(), id);
    }

    @GetMapping("/nearby")
    List<NearbyRequest> nearby(@AuthenticationPrincipal CurrentUser me, @RequestParam(defaultValue = "2") double radiusKm) {
        return service.nearby(me.id(), radiusKm);
    }

    @PostMapping("/nearby/{id}/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void accept(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        service.accept(me.id(), id);
    }

    @DeleteMapping("/nearby/{id}/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void withdraw(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        service.withdraw(me.id(), id);
    }
}
