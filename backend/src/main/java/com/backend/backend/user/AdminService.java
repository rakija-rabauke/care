package com.backend.backend.user;

import com.backend.backend.request.RequestService;
import com.backend.backend.volunteer.VolunteerProfile;
import com.backend.backend.volunteer.VolunteerProfileRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional
public class AdminService {
    /**
     * district and about are null if a volunteer has not filled in the profile yet, and for all other roles.
     * certificates stays an empty list until training certificates exist.
     */
    public record AdminUserDto(Long id, String email, Role role, String fullName, Instant createdAt, boolean blocked,
                               boolean approved, String district, String about, List<Object> certificates) {}

    private final AppUserRepository users;
    private final VolunteerProfileRepository volunteers;
    private final RequestService requests;

    AdminService(AppUserRepository users, VolunteerProfileRepository volunteers, RequestService requests) {
        this.users = users;
        this.volunteers = volunteers;
        this.requests = requests;
    }

    @Transactional(readOnly = true)
    public List<AdminUserDto> users() {
        Map<Long, VolunteerProfile> profiles = volunteers.findAll().stream()
                .collect(Collectors.toMap(VolunteerProfile::getUserId, Function.identity()));
        return users.findAll(Sort.by("fullName")).stream().map(u -> {
            VolunteerProfile v = profiles.get(u.getId());
            return new AdminUserDto(u.getId(), u.getEmail(), u.getRole(), u.getFullName(), u.getCreatedAt(), u.isBlocked(),
                    u.isApproved(), v == null ? null : v.getDistrict(), v == null ? null : v.getDescription(), List.of());
        }).toList();
    }

    /** The team has checked the documents outside of the app. Volunteers need a profile first, so that they can be found. */
    public void approve(Long id) {
        AppUser user = find(id);
        if (!AppUser.needsApproval(user.getRole())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (user.getRole() == Role.volunteer && !volunteers.existsById(id)) throw new ResponseStatusException(HttpStatus.CONFLICT);
        user.approve();
    }

    /** Nobody should wait for a blocked person, so the requests and visits that are not over yet are released as well */
    public void block(Long adminId, Long id) {
        if (adminId.equals(id)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        find(id).block();
        requests.releaseAll(id);
    }

    public void unblock(Long id) {
        find(id).unblock();
    }

    /** Only blocked accounts, so nobody is still waiting for this person. */
    public void delete(Long id) {
        AppUser user = find(id);
        if (!user.isBlocked()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        requests.deleteAll(id);
        users.delete(user);
    }

    private AppUser find(Long id) {
        return users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
