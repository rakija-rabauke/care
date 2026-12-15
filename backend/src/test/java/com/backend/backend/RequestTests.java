package com.backend.backend;

import com.backend.backend.common.Geo;
import com.backend.backend.person.Geocoder;
import com.backend.backend.security.CurrentUser;
import com.backend.backend.user.AppUserRepository;
import com.backend.backend.user.AppUser;
import com.backend.backend.user.UserRef;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Uses the demo accounts, so the demo data is tested as well */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class RequestTests {
    private static final String JAMES = "james.s@beispiel.at", ANNA = "anna.f@beispiel.at";
    private static final String ISABELLA = "isabella.m@beispiel.at", THOMAS = "thomas.k@beispiel.at";
    private static final int IN_A_WEEK = 7;

    @Autowired
    private MockMvc mvc;
    @Autowired
    private AppUserRepository users;
    @MockitoBean
    private Geocoder geocoder;
    @Value("${care.demo.password}")
    private String demoPassword;

    @Test
    void volunteerSeesTheAddressOnlyAfterAccepting() throws Exception {
        int id = createRequest(IN_A_WEEK);
        as(ISABELLA, get("/api/nearby")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)].distanceKm".formatted(id), contains(1.1)))
                .andExpect(jsonPath("$[0].address").doesNotExist());
        as(ISABELLA, get("/api/requests/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.address").value(nullValue()))
                .andExpect(jsonPath("$.requester.name").value("James S."));

        as(ISABELLA, post("/api/nearby/" + id + "/accept")).andExpect(status().isNoContent());
        as(ISABELLA, get("/api/requests/" + id)).andExpect(jsonPath("$.address").value("Hauptstraße 12, 4040 Linz"));
        as(JAMES, get("/api/requests/" + id)).andExpect(jsonPath("$.status").value("confirmed"))
                .andExpect(jsonPath("$.helper.name").value("Isabella M."));

        as(THOMAS, post("/api/nearby/" + id + "/accept")).andExpect(status().isConflict());
        as(THOMAS, get("/api/requests/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void createReturnsTheRequestAndChecksTheInput() throws Exception {
        create(JAMES, IN_A_WEEK, "10:00", "11:30").andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("open"))
                .andExpect(jsonPath("$.start").value("10:00"))
                .andExpect(jsonPath("$.forPerson").value("Eva"))
                .andExpect(jsonPath("$.distanceKm").value(nullValue()));
        create(JAMES, -1, "10:00", "11:00").andExpect(status().isBadRequest());
        create(JAMES, IN_A_WEEK, "11:00", "10:00").andExpect(status().isBadRequest());
        create(ANNA, IN_A_WEEK, "10:00", "11:00").andExpect(status().isForbidden());
    }

    @Test
    void suggestsMatchingVolunteersNearbyAndInvitesThem() throws Exception {
        int id = createRequest(IN_A_WEEK);
        // both offer company within 2 km, Thomas does not
        as(JAMES, get("/api/requests/" + id + "/suggestions")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", contains("Isabella M.", "Sabine R.")));
        as(ANNA, get("/api/requests/" + id + "/suggestions")).andExpect(status().isForbidden());

        String invitation = "/api/requests/" + id + "/invitations/" + id(ISABELLA);
        as(ANNA, put(invitation)).andExpect(status().isForbidden());
        as(JAMES, put(invitation)).andExpect(status().isNoContent());
        as(JAMES, put(invitation)).andExpect(status().isNoContent());
        as(JAMES, put("/api/requests/" + id + "/invitations/" + id(ANNA))).andExpect(status().isNotFound());
        as(JAMES, get("/api/requests/" + id)).andExpect(jsonPath("$.invited", contains((int) id(ISABELLA))));
        as(ISABELLA, get("/api/requests/" + id)).andExpect(jsonPath("$.invited", empty()));
    }

    @Test
    void relativeCancelsRequest() throws Exception {
        int id = createRequest(IN_A_WEEK);
        as(ISABELLA, post("/api/nearby/" + id + "/accept")).andExpect(status().isNoContent());
        as(ANNA, post("/api/requests/" + id + "/cancel")).andExpect(status().isForbidden());
        as(JAMES, post("/api/requests/" + id + "/cancel")).andExpect(status().isNoContent());
        as(JAMES, post("/api/requests/" + id + "/cancel")).andExpect(status().isConflict());

        String inList = "$[?(@.id == %d)].status".formatted(id);
        as(JAMES, get("/api/requests")).andExpect(jsonPath(inList, contains("cancelled")));
        as(ISABELLA, get("/api/requests")).andExpect(jsonPath(inList, empty()));
        as(ISABELLA, get("/api/requests/" + id)).andExpect(jsonPath("$.status").value("cancelled"));
    }

    @Test
    void volunteerCancelsUntilOneDayBefore() throws Exception {
        int id = createRequest(IN_A_WEEK);
        as(JAMES, put("/api/requests/" + id + "/invitations/" + id(ISABELLA))).andExpect(status().isNoContent());
        as(ISABELLA, post("/api/nearby/" + id + "/accept")).andExpect(status().isNoContent());
        as(THOMAS, delete("/api/nearby/" + id + "/accept")).andExpect(status().isForbidden());
        as(ISABELLA, delete("/api/nearby/" + id + "/accept")).andExpect(status().isNoContent());
        as(JAMES, get("/api/requests/" + id)).andExpect(jsonPath("$.status").value("open"))
                .andExpect(jsonPath("$.helper").value(nullValue()))
                .andExpect(jsonPath("$.invited", empty()));

        // 00:00 tomorrow is always less than 24 hours away
        int soon = JsonPath.read(create(JAMES, 1, "00:00", "01:00").andReturn().getResponse().getContentAsString(), "$.id");
        as(ISABELLA, get("/api/requests/" + soon)).andExpect(jsonPath("$.status").value("urgent"));
        as(ISABELLA, post("/api/nearby/" + soon + "/accept")).andExpect(status().isNoContent());
        as(ISABELLA, delete("/api/nearby/" + soon + "/accept")).andExpect(status().isConflict());
    }

    @Test
    void addsCaredPersonsWithAKnownAddress() throws Exception {
        when(geocoder.findArea("Altenberger Straße 69, 4040 Linz")).thenReturn(Optional.of(Geo.blurred(14.3195, 48.3366)));
        when(geocoder.findArea("Gibt es nicht 1")).thenReturn(Optional.empty());
        String body = """
                {"name":"Rosa","relation":"neighbour","address":"%s","district":"Linz-Auhof"}""";
        as(ANNA, json(post("/api/cared-persons"), body.formatted("Altenberger Straße 69, 4040 Linz"))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.relation").value("neighbour"));
        as(ANNA, json(post("/api/cared-persons"), body.formatted("Gibt es nicht 1"))).andExpect(status().isBadRequest());
        as(ANNA, get("/api/cared-persons")).andExpect(jsonPath("$[*].name", contains("Franz", "Rosa")));
        as(ISABELLA, get("/api/cared-persons")).andExpect(status().isForbidden());
    }

    @Test
    void showsProfileAndPointsOfVolunteers() throws Exception {
        as(JAMES, get("/api/helpers/" + id(ISABELLA))).andExpect(status().isOk())
                .andExpect(jsonPath("$.distanceKm").value(1.1))
                .andExpect(jsonPath("$.types", contains("company", "escort")))
                .andExpect(jsonPath("$.availability.th", contains("evening")))
                .andExpect(jsonPath("$.availability.mo", empty()));
        as(JAMES, get("/api/helpers/" + id(ANNA))).andExpect(status().isNotFound());
        // 7 visits for company (6 x 1.5 h, 1 x 2 h) and 2 as escort (1.5 h)
        as(ISABELLA, get("/api/me/stats")).andExpect(jsonPath("$.points").value(90))
                .andExpect(jsonPath("$.visits.company").value(7))
                .andExpect(jsonPath("$.visits.escort").value(2))
                .andExpect(jsonPath("$.visits.everyday").value(0))
                .andExpect(jsonPath("$.hours").value(14.0));
    }

    @Test
    void accountsWithoutExampleRequestsStartEmpty() throws Exception {
        String lisa = "lisa.h@beispiel.at", peter = "peter.w@beispiel.at";
        as(peter, get("/api/requests")).andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
        as(peter, get("/api/cared-persons")).andExpect(jsonPath("$[*].name", contains("Rosa")));
        // 5 km is the largest radius in the frontend
        as(lisa, get("/api/nearby?radiusKm=5")).andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
        as(lisa, get("/api/me/stats")).andExpect(jsonPath("$.points").value(0));
    }

    @Test
    void demoAdminCanLogIn() throws Exception {
        var session = mvc.perform(post("/api/login").with(csrf()).param("email", "admin@beispiel.at").param("password", demoPassword))
                .andExpect(status().isNoContent())
                .andReturn().getRequest().getSession();
        mvc.perform(get("/api/me").session((MockHttpSession) session))
                .andExpect(jsonPath("$.role").value("admin"))
                .andExpect(jsonPath("$.approved").value(true));
    }

    @Test
    void shortensNames() {
        assertEquals("Isabella M.", UserRef.shorten(" Isabella Maria Moser "));
        assertEquals("Isabella", UserRef.shorten("Isabella"));
    }

    private int createRequest(int inDays) throws Exception {
        return JsonPath.read(create(JAMES, inDays, "10:00", "11:30").andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id");
    }

    /** Request for Eva, who belongs to James */
    private ResultActions create(String email, int inDays, String start, String end) throws Exception {
        List<Integer> ids = JsonPath.read(as(JAMES, get("/api/cared-persons")).andReturn().getResponse().getContentAsString(),
                "$[?(@.name == 'Eva')].id");
        return as(email, json(post("/api/requests"), """
                {"caredPersonId":%d,"type":"company","title":"Spaziergang","note":"","date":"%s","start":"%s","end":"%s"}"""
                .formatted(ids.getFirst(), LocalDate.now(ZoneId.of("Europe/Vienna")).plusDays(inDays), start, end)));
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private ResultActions as(String email, MockHttpServletRequestBuilder request) throws Exception {
        AppUser account = users.findByEmail(email).orElseThrow();
        return mvc.perform(request.with(csrf()).with(user(new CurrentUser(account.getId(), email, "", account.getRole(), account.isBlocked()))));
    }

    private long id(String email) {
        return users.findByEmail(email).orElseThrow().getId();
    }
}
