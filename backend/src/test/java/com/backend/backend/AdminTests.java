package com.backend.backend;

import com.backend.backend.common.Geo;
import com.backend.backend.request.HelpRequestRepository;
import com.backend.backend.request.RequestStatus;
import com.backend.backend.security.CurrentUser;
import com.backend.backend.user.AppUser;
import com.backend.backend.user.AppUserRepository;
import com.backend.backend.user.Role;
import com.backend.backend.volunteer.VolunteerProfile;
import com.backend.backend.volunteer.VolunteerProfileRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AdminTests {
    private static final String PASSWORD = "test1234";
    private static final String PETER = "peter.w@beispiel.at", LISA = "lisa.h@beispiel.at", MARKUS = "markus.b@beispiel.at";
    private static final String ISABELLA = "isabella.m@beispiel.at", JAMES = "james.s@beispiel.at", EVA = "eva@beispiel.at";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private AppUserRepository users;
    @Autowired
    private HelpRequestRepository requests;
    @Autowired
    private VolunteerProfileRepository volunteers;
    @Autowired
    private EntityManager em;

    private AppUser admin;

    @BeforeEach
    void createAdmin() {
        admin = users.save(new AppUser("admin@b.at", "", Role.admin, "Ada Admin"));
    }

    @Test
    void listsUsersWithoutPasswords() throws Exception {
        long id = register("v@b.at", "volunteer");
        asAdmin(get("/api/admin/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)].email".formatted(id)).value("v@b.at"))
                .andExpect(jsonPath("$[?(@.id == %d)].role".formatted(id)).value("volunteer"))
                .andExpect(jsonPath("$[?(@.id == %d)].approved".formatted(id)).value(false))
                .andExpect(jsonPath("$[?(@.id == %d)].blocked".formatted(id)).value(false))
                .andExpect(jsonPath("$[?(@.id == %d)].createdAt".formatted(id)).isNotEmpty())
                .andExpect(jsonPath("$[?(@.id == %d)].certificates[*]".formatted(id), empty()))
                .andExpect(jsonPath("$[*].passwordHash").doesNotExist());
    }

    @Test
    void volunteersNeedAProfileBeforeApproval() throws Exception {
        long id = register("v@b.at", "volunteer");
        asAdmin(put("/api/admin/users/" + id + "/approval")).andExpect(status().isConflict());
    }

    @Test
    void approvalUnlocksRequestsForVolunteers() throws Exception {
        long id = register("v@b.at", "volunteer");
        volunteers.saveAndFlush(new VolunteerProfile(id, "Wien", Geo.point(16.37, 48.21)));
        MockHttpSession session = login("v@b.at", 204);
        mvc.perform(get("/api/nearby").session(session)).andExpect(status().isForbidden());

        asAdmin(put("/api/admin/users/" + id + "/approval")).andExpect(status().isNoContent());

        mvc.perform(get("/api/me").session(session)).andExpect(jsonPath("$.approved").value(true));
        mvc.perform(get("/api/nearby").session(session)).andExpect(status().isOk());
    }

    @Test
    void approvingTwiceIsFine() throws Exception {
        long id = register("org@b.at", "organisation");
        asAdmin(put("/api/admin/users/" + id + "/approval")).andExpect(status().isNoContent());
        asAdmin(put("/api/admin/users/" + id + "/approval")).andExpect(status().isNoContent());
    }

    @Test
    void rolesWithoutApprovalCannotBeApproved() throws Exception {
        long id = register("a@b.at", "relative");
        asAdmin(put("/api/admin/users/" + id + "/approval")).andExpect(status().isBadRequest());
    }

    @Test
    void unknownUsersAreNotFound() throws Exception {
        asAdmin(put("/api/admin/users/999999/approval")).andExpect(status().isNotFound());
        asAdmin(put("/api/admin/users/999999/block")).andExpect(status().isNotFound());
        asAdmin(delete("/api/admin/users/999999/block")).andExpect(status().isNotFound());
        asAdmin(delete("/api/admin/users/999999")).andExpect(status().isNotFound());
    }

    @Test
    void blockAndUnblock() throws Exception {
        long id = register("a@b.at", "relative");
        MockHttpSession session = login("a@b.at", 204);

        asAdmin(put("/api/admin/users/" + id + "/block")).andExpect(status().isNoContent());
        mvc.perform(get("/api/me").session(session)).andExpect(status().isUnauthorized());
        login("a@b.at", 423);
        asAdmin(get("/api/admin/users")).andExpect(jsonPath("$[?(@.id == %d)].blocked".formatted(id)).value(true));

        asAdmin(delete("/api/admin/users/" + id + "/block")).andExpect(status().isNoContent());
        login("a@b.at", 204);
    }

    @Test
    void adminsCannotBlockThemselves() throws Exception {
        asAdmin(put("/api/admin/users/" + admin.getId() + "/block")).andExpect(status().isBadRequest());
    }

    @Test
    void changesNeedTheCsrfToken() throws Exception {
        long id = register("v@b.at", "volunteer");
        mvc.perform(put("/api/admin/users/" + id + "/approval").with(user(currentAdmin())))
                .andExpect(status().isForbidden());
    }

    // ---------- blocking and requests (Traun demo accounts, they start without requests) ----------

    @Test
    void blockingAFamilyCancelsItsRequests() throws Exception {
        int open = createRequestForRosa(3);
        int confirmed = createRequestForRosa(4);
        as(LISA, post("/api/nearby/" + confirmed + "/accept")).andExpect(status().isNoContent());

        asAdmin(put("/api/admin/users/" + id(PETER) + "/block")).andExpect(status().isNoContent());

        assertEquals(RequestStatus.cancelled, requests.findById((long) open).orElseThrow().getStatus());
        // the volunteer still sees the visit, as cancelled
        as(LISA, get("/api/requests/" + confirmed)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("cancelled"));
        as(LISA, get("/api/nearby?radiusKm=5")).andExpect(jsonPath("$", empty()));
    }

    @Test
    void blockingAVolunteerReopensTheirVisits() throws Exception {
        int request = createRequestForRosa(3);
        as(LISA, post("/api/nearby/" + request + "/accept")).andExpect(status().isNoContent());

        asAdmin(put("/api/admin/users/" + id(LISA) + "/block")).andExpect(status().isNoContent());

        as(PETER, get("/api/requests/" + request))
                .andExpect(jsonPath("$.status").value("open"))
                .andExpect(jsonPath("$.helper").value(nullValue()));
        as(MARKUS, post("/api/nearby/" + request + "/accept")).andExpect(status().isNoContent());
    }

    @Test
    void blockingAnInvitedVolunteerRemovesTheInvitation() throws Exception {
        int request = createRequestForRosa(3);
        long markus = id(MARKUS);
        as(PETER, put("/api/requests/" + request + "/invitations/" + markus)).andExpect(status().isNoContent());
        as(PETER, get("/api/requests/" + request)).andExpect(jsonPath("$.invited", hasItem((int) markus)));

        asAdmin(put("/api/admin/users/" + markus + "/block")).andExpect(status().isNoContent());

        as(PETER, get("/api/requests/" + request))
                .andExpect(jsonPath("$.status").value("open"))
                .andExpect(jsonPath("$.invited", empty()));
    }

    @Test
    void pastVisitsStayAsTheyAre() throws Exception {
        long isabella = id(ISABELLA);
        int past = requests.findByVolunteerIdAndStatusAndEndsAtBefore(isabella, RequestStatus.confirmed, Instant.now()).size();
        assertTrue(past > 0, "the demo data should have past visits of Isabella");

        asAdmin(put("/api/admin/users/" + isabella + "/block")).andExpect(status().isNoContent());

        assertEquals(past, requests.findByVolunteerIdAndStatusAndEndsAtBefore(isabella, RequestStatus.confirmed, Instant.now()).size());
    }

    @Test
    void unblockingDoesNotBringRequestsBack() throws Exception {
        int request = createRequestForRosa(3);
        asAdmin(put("/api/admin/users/" + id(PETER) + "/block")).andExpect(status().isNoContent());
        asAdmin(delete("/api/admin/users/" + id(PETER) + "/block")).andExpect(status().isNoContent());

        as(PETER, get("/api/requests/" + request)).andExpect(jsonPath("$.status").value("cancelled"));
    }

    // ---------- deleting ----------

    @Test
    void onlyBlockedAccountsCanBeDeleted() throws Exception {
        long id = register("a@b.at", "relative");
        MockHttpSession session = login("a@b.at", 204);
        asAdmin(delete("/api/admin/users/" + id)).andExpect(status().isConflict());

        blockAndDelete(id);

        asAdmin(get("/api/admin/users")).andExpect(jsonPath("$[?(@.id == %d)]".formatted(id), empty()));
        mvc.perform(get("/api/me").session(session)).andExpect(status().isUnauthorized());
        login("a@b.at", 401);
        register("a@b.at", "relative");
    }

    @Test
    void onlyAdminsCanDelete() throws Exception {
        as(PETER, delete("/api/admin/users/" + id(LISA))).andExpect(status().isForbidden());
    }

    /** James has visits, ratings, messages and Eva, who has her own account */
    @Test
    void deletingAFamilyDeletesItsPersonsAndVisits() throws Exception {
        long james = id(JAMES);
        blockAndDelete(james);

        assertEquals(0, count("select count(*) from help_request where created_by = " + james));
        assertEquals(0, count("select count(*) from cared_person p where not exists (select 1 from caregiver c where c.cared_person_id = p.id)"));
        as(EVA, get("/api/me")).andExpect(status().isOk()).andExpect(jsonPath("$.familyContact").value(nullValue()));
        as(EVA, get("/api/requests")).andExpect(jsonPath("$", empty()));
        as(ISABELLA, get("/api/conversations")).andExpect(status().isOk()).andExpect(jsonPath("$[?(@.userId == %d)]".formatted(james), empty()));
        as(ISABELLA, get("/api/requests")).andExpect(status().isOk());
    }

    @Test
    void deletingAVolunteerKeepsTheFamily() throws Exception {
        long isabella = id(ISABELLA);
        blockAndDelete(isabella);

        assertEquals(0, count("select count(*) from help_request where volunteer_id = " + isabella));
        as(JAMES, get("/api/requests")).andExpect(status().isOk());
        as(JAMES, get("/api/cared-persons")).andExpect(jsonPath("$[*].name", hasItem("Eva")));
    }

    @Test
    void deletingTheAccountOfAPersonKeepsThePerson() throws Exception {
        long visits = count("select count(*) from help_request");
        blockAndDelete(id(EVA));

        as(JAMES, get("/api/cared-persons")).andExpect(jsonPath("$[?(@.name == 'Eva')].accountEmail", hasItem(nullValue())));
        assertEquals(visits, count("select count(*) from help_request"));
    }

    private void blockAndDelete(long id) throws Exception {
        asAdmin(put("/api/admin/users/" + id + "/block")).andExpect(status().isNoContent());
        asAdmin(delete("/api/admin/users/" + id)).andExpect(status().isNoContent());
    }

    private long count(String sql) {
        return ((Number) em.createNativeQuery(sql).getSingleResult()).longValue();
    }

    private ResultActions asAdmin(MockHttpServletRequestBuilder request) throws Exception {
        return perform(request.with(csrf()).with(user(currentAdmin())));
    }

    private ResultActions as(String email, MockHttpServletRequestBuilder request) throws Exception {
        AppUser account = users.findByEmail(email).orElseThrow();
        return perform(request.with(csrf())
                .with(user(new CurrentUser(account.getId(), email, "", account.getRole(), account.isBlocked()))));
    }

    /**
     * The whole test is one transaction, so all requests would share one persistence context. Clearing it after
     * every request behaves like the real app, where every request has its own. Otherwise entities stay stale
     * after bulk updates like accepting a request.
     */
    private ResultActions perform(MockHttpServletRequestBuilder request) throws Exception {
        ResultActions result = mvc.perform(request);
        em.flush();
        em.clear();
        return result;
    }

    private long id(String email) {
        return users.findByEmail(email).orElseThrow().getId();
    }

    /** Request of Peter for Rosa in Traun, from 10:00 to 11:30 */
    private int createRequestForRosa(int inDays) throws Exception {
        List<Integer> rosa = JsonPath.read(as(PETER, get("/api/cared-persons")).andReturn().getResponse().getContentAsString(),
                "$[?(@.name == 'Rosa')].id");
        String body = as(PETER, post("/api/requests").contentType(MediaType.APPLICATION_JSON).content("""
                {"caredPersonId":%d,"type":"company","title":"Spaziergang","note":"","date":"%s","start":"10:00","end":"11:30"}"""
                .formatted(rosa.getFirst(), LocalDate.now(ZoneId.of("Europe/Vienna")).plusDays(inDays))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private CurrentUser currentAdmin() {
        return new CurrentUser(admin.getId(), admin.getEmail(), "", Role.admin, false);
    }

    private long register(String email, String role) throws Exception {
        String body = mvc.perform(post("/api/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("""
                        {"email":"%s","password":"%s","role":"%s","fullName":"Test A"}""".formatted(email, PASSWORD, role)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private MockHttpSession login(String email, int expected) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/login").with(csrf()).param("email", email).param("password", PASSWORD))
                .andExpect(status().is(expected))
                .andReturn().getRequest().getSession();
    }
}
