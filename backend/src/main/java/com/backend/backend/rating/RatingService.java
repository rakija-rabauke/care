package com.backend.backend.rating;

import com.backend.backend.person.CaregiverRepository;
import com.backend.backend.request.HelpRequest;
import com.backend.backend.request.HelpRequestRepository;
import com.backend.backend.request.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@Service
@Transactional
public class RatingService {
    private final RatingRepository ratings;
    private final VisitReportRepository reports;
    private final HelpRequestRepository requests;
    private final CaregiverRepository caregivers;

    RatingService(RatingRepository ratings, VisitReportRepository reports, HelpRequestRepository requests, CaregiverRepository caregivers) {
        this.ratings = ratings;
        this.reports = reports;
        this.requests = requests;
        this.caregivers = caregivers;
    }

    public void rate(Long userId, Long requestId, RatingController.RatingDto in) {
        HelpRequest r = lock(requestId);
        if (!caregivers.existsByCaredPersonIdAndUserId(r.getCaredPerson().getId(), userId)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        requireFirst(r, ratings);
        ratings.save(new Rating(requestId, userId, in.stars(), in.comment().strip(), in.isPublic(), in.good()));
    }

    public void report(Long volunteerId, Long requestId, RatingController.ReportDto in) {
        HelpRequest r = lock(requestId);
        if (!volunteerId.equals(r.getVolunteerId())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        requireFirst(r, reports);
        reports.save(new VisitReport(requestId, in.tookPlace(), in.stars(), in.mood(), in.food(), in.comment().strip()));
    }

    private HelpRequest lock(Long requestId) {
        return requests.findForUpdate(requestId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    /** The visit has to be over, and each side can only answer once */
    private void requireFirst(HelpRequest r, JpaRepository<?, Long> answers) {
        if (r.getStatus() != RequestStatus.confirmed || r.getEndsAt().isAfter(Instant.now()) || answers.existsById(r.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
    }
}
