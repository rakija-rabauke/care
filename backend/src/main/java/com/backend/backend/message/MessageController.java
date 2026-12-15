package com.backend.backend.message;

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

/** Chat between a family and a volunteer. The id in the address is the user id of the other person. */
@RestController
@RequestMapping("/api/conversations")
public class MessageController {
    public record SendDto(@NotBlank @Size(max = 4000) String text) {}
    public record MessageDto(Long id, boolean fromMe, String text, Instant sentAt) {}
    /** requestTitle: the latest visit of the two, null if there is none */
    public record ConversationDto(Long userId, String name, Role role, String requestTitle, long unread, List<MessageDto> messages) {}

    private final MessageService service;

    MessageController(MessageService service) {
        this.service = service;
    }

    @GetMapping
    List<ConversationDto> mine(@AuthenticationPrincipal CurrentUser me) {
        return service.findMine(me.id());
    }

    @GetMapping("/{userId}")
    ConversationDto one(@AuthenticationPrincipal CurrentUser me, @PathVariable Long userId) {
        return service.find(me, userId);
    }

    @PostMapping("/{userId}")
    @ResponseStatus(HttpStatus.CREATED)
    MessageDto send(@AuthenticationPrincipal CurrentUser me, @PathVariable Long userId, @Valid @RequestBody SendDto in) {
        return service.send(me, userId, in.text().strip());
    }

    @PostMapping("/{userId}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void read(@AuthenticationPrincipal CurrentUser me, @PathVariable Long userId) {
        service.markRead(me.id(), userId);
    }
}
