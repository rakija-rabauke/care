package com.backend.backend.support;

import com.backend.backend.support.SupportController.ConversationDto;
import com.backend.backend.support.SupportController.MessageDto;
import com.backend.backend.support.SupportMessageRepository.Unread;
import com.backend.backend.user.AppUser;
import com.backend.backend.user.AppUserRepository;
import com.backend.backend.user.Role;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class SupportService {
    private static final Set<Role> CAN_CHAT = EnumSet.of(Role.relative, Role.volunteer, Role.organisation);

    private final SupportMessageRepository messages;
    private final AppUserRepository users;

    SupportService(SupportMessageRepository messages, AppUserRepository users) {
        this.messages = messages;
        this.users = users;
    }

    public List<MessageDto> find(Long userId) {
        requireUser(userId);
        return messages.findByUserIdOrderById(userId).stream().map(SupportService::toDto).toList();
    }

    @Transactional
    public MessageDto send(Long userId, boolean fromTeam, String text) {
        requireUser(userId);
        return toDto(messages.save(new SupportMessage(userId, fromTeam, text)));
    }

    @Transactional
    public void markRead(Long userId, boolean asTeam) {
        requireUser(userId);
        messages.markRead(userId, !asTeam, Instant.now());
    }

    /** All conversations for the team, the newest first */
    public List<ConversationDto> conversations() {
        List<SupportMessage> latest = messages.findLatest();
        Map<Long, AppUser> byId = users.findAllById(latest.stream().map(SupportMessage::getUserId).toList()).stream()
                .collect(Collectors.toMap(AppUser::getId, Function.identity()));
        Map<Long, Long> unread = messages.countUnread().stream().collect(Collectors.toMap(Unread::userId, Unread::count));
        return latest.stream().map(m -> {
            AppUser user = byId.get(m.getUserId());
            return new ConversationDto(user.getId(), user.getFullName(), user.getRole(), user.isBlocked(),
                    m.getText(), m.getSentAt(), unread.getOrDefault(user.getId(), 0L));
        }).toList();
    }

    private void requireUser(Long id) {
        if (users.findById(id).filter(u -> CAN_CHAT.contains(u.getRole())).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private static MessageDto toDto(SupportMessage m) {
        return new MessageDto(m.getId(), m.isFromTeam(), m.getText(), m.getSentAt(), m.getReadAt() != null);
    }
}
