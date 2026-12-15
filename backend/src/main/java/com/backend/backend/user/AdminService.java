package com.backend.backend.user;

import com.backend.backend.request.RequestService;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
@Transactional
public class AdminService {
    public record AdminUserDto(Long id, String email, Role role, String fullName,
                               Instant createdAt, boolean blocked, boolean approved, List<Object> certificates) {
        static AdminUserDto of(AppUser u) {
            return new AdminUserDto(u.getId(), u.getEmail(), u.getRole(), u.getFullName(), u.getCreatedAt(),
                    u.isBlocked(), u.isApproved(), List.of());
        }
    }

    private final AppUserRepository users;
    private final RequestService requests;

    AdminService(AppUserRepository users, RequestService requests) {
        this.users = users;
        this.requests = requests;
    }

    @Transactional(readOnly = true)
    public List<AdminUserDto> users() {
        return users.findAll(Sort.by("fullName")).stream().map(AdminUserDto::of).toList();
    }

    public void approve(Long id) {
        AppUser user = find(id);
        if (!AppUser.needsApproval(user.getRole())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        user.approve();
    }

    public void block(Long adminId, Long id) {
        if (adminId.equals(id)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        find(id).block();
        requests.releaseBlocked(id);
    }

    public void unblock(Long id) {
        find(id).unblock();
    }

    private AppUser find(Long id) {
        return users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
