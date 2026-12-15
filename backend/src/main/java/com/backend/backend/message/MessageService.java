package com.backend.backend.message;

import com.backend.backend.message.MessageController.ConversationDto;
import com.backend.backend.message.MessageController.MessageDto;
import com.backend.backend.request.HelpRequest;
import com.backend.backend.request.HelpRequestRepository;
import com.backend.backend.request.RequestStatus;
import com.backend.backend.security.CurrentUser;
import com.backend.backend.user.AppUser;
import com.backend.backend.user.AppUserRepository;
import com.backend.backend.user.Role;
import com.backend.backend.user.UserRef;
import com.backend.backend.volunteer.VolunteerProfile;
import com.backend.backend.volunteer.VolunteerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class MessageService {
    private final MessageRepository messages;
    private final AppUserRepository users;
    private final HelpRequestRepository requests;
    private final VolunteerProfileRepository volunteers;

    MessageService(MessageRepository messages, AppUserRepository users, HelpRequestRepository requests, VolunteerProfileRepository volunteers) {
        this.messages = messages;
        this.users = users;
        this.requests = requests;
        this.volunteers = volunteers;
    }

    /** All conversations with their messages, the newest first */
    public List<ConversationDto> findMine(Long myId) {
        // shortcut: always sends all messages, load them page by page when chats get long
        Map<Long, List<Message>> byPartner = messages.findByUser(myId).stream()
                .collect(Collectors.groupingBy(m -> myId.equals(m.getSenderId()) ? m.getRecipientId() : m.getSenderId()));
        List<HelpRequest> visits = byPartner.isEmpty() ? List.of() : requests.findVisibleTo(myId);
        return users.findAllById(byPartner.keySet()).stream()
                .map(partner -> toDto(myId, partner, byPartner.get(partner.getId()), visits))
                .sorted(Comparator.comparing((ConversationDto c) -> c.messages().getLast().sentAt()).reversed())
                .toList();
    }

    /** Also works before the first message, so that the page knows the name */
    public ConversationDto find(CurrentUser me, Long partnerId) {
        AppUser partner = requirePartner(partnerId);
        List<Message> thread = messages.findBetween(me.id(), partnerId);
        if (thread.isEmpty()) requireContact(me, partner);
        return toDto(me.id(), partner, thread, requests.findVisibleTo(me.id()));
    }

    @Transactional
    public MessageDto send(CurrentUser me, Long partnerId, String text) {
        AppUser partner = requirePartner(partnerId);
        if (partner.isBlocked()) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (messages.findBetween(me.id(), partnerId).isEmpty()) requireContact(me, partner);
        return toDto(me.id(), messages.save(new Message(me.id(), partnerId, text)));
    }

    @Transactional
    public void markRead(Long myId, Long partnerId) {
        messages.markRead(partnerId, myId, Instant.now());
    }

    /**
     * Who may write first: families to volunteers who have accepted one of their requests,
     * checked volunteers to everybody with an open request or a visit together.
     */
    private void requireContact(CurrentUser me, AppUser partner) {
        boolean allowed = switch (me.role()) {
            case relative -> requests.existsByCreatedByAndVolunteerId(me.id(), partner.getId());
            case volunteer -> volunteers.findById(me.id()).map(VolunteerProfile::isChecked).orElse(false)
                    && (requests.existsByCreatedByAndVolunteerId(partner.getId(), me.id())
                    || requests.existsByCreatedByAndStatusAndStartsAtAfter(partner.getId(), RequestStatus.open, Instant.now()));
            default -> false;
        };
        if (!allowed) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }

    private AppUser requirePartner(Long id) {
        return users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
    }

    private ConversationDto toDto(Long myId, AppUser partner, List<Message> thread, List<HelpRequest> visits) {
        Long partnerId = partner.getId();
        String title = visits.stream()
                .filter(r -> partner.getRole() == Role.volunteer ? partnerId.equals(r.getVolunteerId()) : partnerId.equals(r.getCreatedBy()))
                .reduce((first, second) -> second).map(HelpRequest::getTitle).orElse(null);
        long unread = thread.stream().filter(m -> partnerId.equals(m.getSenderId()) && m.getReadAt() == null).count();
        return new ConversationDto(partnerId, UserRef.of(partner).name(), partner.getRole(), title, unread,
                thread.stream().map(m -> toDto(myId, m)).toList());
    }

    private MessageDto toDto(Long myId, Message m) {
        return new MessageDto(m.getId(), myId.equals(m.getSenderId()), m.getText(), m.getSentAt());
    }
}
