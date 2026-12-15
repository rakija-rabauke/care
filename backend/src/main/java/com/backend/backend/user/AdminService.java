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
    private final AppUserRepository users;
    private final VolunteerProfileRepository volunteers;
    private final RequestService requests;

    AdminService(AppUserRepository users, VolunteerProfileRepository volunteers, RequestService requests) {
        this.users = users;
        this.volunteers = volunteers;
        this.requests = requests;
    }

    @Transactional(readOnly = true)
    public List<AdminController.AdminUserDto> findUsers() {
        Map<Long, VolunteerProfile> profiles = volunteers.findAll().stream()
                .collect(Collectors.toMap(VolunteerProfile::getUserId, Function.identity()));
        return users.findAll(Sort.by("fullName")).stream().map(u -> {
            VolunteerProfile v = profiles.get(u.getId());
            return new AdminController.AdminUserDto(u.getId(), u.getEmail(), u.getRole(), u.getFullName(), u.getCreatedAt(), u.isBlocked(),
                    u.getRole() != Role.volunteer || (v != null && v.isChecked()),
                    v == null ? null : v.getDistrict(), v == null ? null : v.getDescription());
        }).toList();
    }

    /** The team has checked the ID and the training outside of the app */
    public void approve(Long id) {
        if (find(id).getRole() != Role.volunteer) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        VolunteerProfile profile = volunteers.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT));
        if (!profile.isChecked()) profile.markChecked(Instant.now());
    }

    /** Nobody should wait for a blocked person, so the visits that are not over yet are cancelled as well */
    public void block(Long myId, Long id) {
        if (myId.equals(id)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        find(id).setBlocked(true);
        requests.releaseAll(id);
    }

    public void unblock(Long id) {
        find(id).setBlocked(false);
    }

    private AppUser find(Long id) {
        return users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
