package com.backend.backend.support;

import com.backend.backend.security.CurrentUser;
import com.backend.backend.user.Role;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

/** Chat between a user and the C.A.R.E. team */
@RestController
@RequestMapping("/api")
public class SupportController {
    public record SendDto(@NotBlank @Size(max = 4000) String text) {}
    public record MessageDto(Long id, boolean fromTeam, String text, Instant sentAt, boolean read) {}
    public record ConversationDto(Long userId, String fullName, Role role, boolean blocked, String lastText, Instant lastAt, long unread) {}

    private final SupportService service;

    SupportController(SupportService service) {
        this.service = service;
    }

    // ---------- user ----------

    @GetMapping("/support")
    List<MessageDto> mine(@AuthenticationPrincipal CurrentUser me) {
        return service.find(me.id());
    }

    @PostMapping("/support")
    @ResponseStatus(HttpStatus.CREATED)
    MessageDto ask(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody SendDto in) {
        return service.send(me.id(), false, in.text().strip());
    }

    @PostMapping("/support/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void read(@AuthenticationPrincipal CurrentUser me) {
        service.markRead(me.id(), false);
    }

    // ---------- team ----------

    @GetMapping("/admin/support")
    List<ConversationDto> conversations() {
        return service.conversations();
    }

    @GetMapping("/admin/support/{userId}")
    List<MessageDto> one(@PathVariable Long userId) {
        return service.find(userId);
    }

    @PostMapping("/admin/support/{userId}")
    @ResponseStatus(HttpStatus.CREATED)
    MessageDto answer(@PathVariable Long userId, @Valid @RequestBody SendDto in) {
        return service.send(userId, true, in.text().strip());
    }

    @PostMapping("/admin/support/{userId}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void readAsTeam(@PathVariable Long userId) {
        service.markRead(userId, true);
    }
}
