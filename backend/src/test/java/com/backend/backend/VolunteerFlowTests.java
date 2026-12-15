package com.backend.backend;

import com.backend.backend.common.Geo;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.ResultActions;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** From the registration of a volunteer to the rating. The new accounts live in Vienna, far away from the demo accounts. */
class VolunteerFlowTests extends DemoAccountTests {
    private static final String ADDRESS = "Stephansplatz 1, 1010 Wien", PASSWORD = "test1234";
    private static final String PROFILE = """
            {"about":"Hallo","address":"%s","district":"Wien-Mitte","types":["company"],"availability":{"mo":["morning"]}}""";

    @Test
    void volunteerNeedsProfileAndApproval() throws Exception {
        String nina = register("nina@b.at", "volunteer");
        String approval = "/api/admin/users/" + id(nina) + "/approval";
        as(nina, get("/api/me/volunteer-profile")).andExpect(status().isOk()).andExpect(content().string(anyOf(is(""), is("null"))));
        as(ADMIN, put(approval)).andExpect(status().isConflict());

        // the first time needs an address that exists
        as(nina, json(put("/api/me/volunteer-profile"), PROFILE.formatted(""))).andExpect(status().isBadRequest());
        as(nina, json(put("/api/me/volunteer-profile"), PROFILE.formatted("Gibt es nicht 1"))).andExpect(status().isBadRequest());
        saveProfile(nina);
        as(nina, get("/api/me")).andExpect(jsonPath("$.hasProfile").value(true)).andExpect(jsonPath("$.approved").value(false));
        as(nina, get("/api/nearby")).andExpect(status().isForbidden());
        as(JAMES, get("/api/helpers/" + id(nina))).andExpect(status().isNotFound());

        as(nina, put(approval)).andExpect(status().isForbidden());
        as(ADMIN, get("/api/admin/users")).andExpect(jsonPath("$[?(@.email == 'nina@b.at')].approved", contains(false)))
                .andExpect(jsonPath("$[?(@.email == 'nina@b.at')].district", contains("Wien-Mitte")));
        as(ADMIN, put(approval)).andExpect(status().isNoContent());
        as(nina, get("/api/me")).andExpect(jsonPath("$.approved").value(true));
        as(nina, get("/api/nearby")).andExpect(status().isOk());

        // changes without an address keep the approval
        as(nina, json(put("/api/me/volunteer-profile"), """
                {"about":"Neu","district":"Wien","types":["escort"],"availability":{"tu":["evening"]}}""")).andExpect(status().isNoContent());
        as(JAMES, get("/api/helpers/" + id(nina))).andExpect(jsonPath("$.about").value("Neu"))
                .andExpect(jsonPath("$.types", contains("escort")))
                .andExpect(jsonPath("$.availability.mo", empty()))
                .andExpect(jsonPath("$.availability.tu", contains("evening")));
    }

    @Test
    void blockingLogsOutAndReleasesTheVisits() throws Exception {
        String ben = register("ben@b.at", "relative"), olga = register("olga@b.at", "volunteer");
        saveProfile(olga);
        as(ADMIN, put("/api/admin/users/" + id(olga) + "/approval")).andExpect(status().isNoContent());
        int request = request(ben);
        as(olga, post("/api/nearby/" + request + "/accept")).andExpect(status().isNoContent());

        MockHttpSession session = login(olga, PASSWORD, 204);
        String block = "/api/admin/users/" + id(olga) + "/block";
        as(ben, put(block)).andExpect(status().isForbidden());
        as(ADMIN, put("/api/admin/users/" + id(ADMIN) + "/block")).andExpect(status().isBadRequest());
        as(ADMIN, put(block)).andExpect(status().isNoContent());
        mvc.perform(get("/api/me").session(session)).andExpect(status().isUnauthorized());
        login(olga, PASSWORD, 423);
        login(olga, "wrong1234", 401);
        as(ben, get("/api/requests/" + request)).andExpect(jsonPath("$.status").value("open")).andExpect(jsonPath("$.helper").value(nullValue()));
        as(ben, get("/api/requests/" + request + "/suggestions")).andExpect(jsonPath("$[*].id", not(hasItem((int) id(olga)))));

        as(ADMIN, delete(block)).andExpect(status().isNoContent());
        login(olga, PASSWORD, 204);
        as(olga, post("/api/nearby/" + request + "/accept")).andExpect(status().isNoContent());
        as(ADMIN, put("/api/admin/users/" + id(ben) + "/block")).andExpect(status().isNoContent());
        as(olga, get("/api/requests/" + request)).andExpect(jsonPath("$.status").value("cancelled"));
    }

    @Test
    void familyAndVolunteerWriteToEachOther() throws Exception {
        String carla = register("carla@b.at", "relative"), emil = register("emil@b.at", "volunteer");
        String toEmil = "/api/conversations/" + id(emil), toCarla = "/api/conversations/" + id(carla);
        saveProfile(emil);
        request(carla);
        // not approved yet, and a family cannot write to volunteers it does not know
        as(emil, json(post(toCarla), text("Hallo"))).andExpect(status().isForbidden());
        as(carla, json(post(toEmil), text("Hallo"))).andExpect(status().isForbidden());
        as(ADMIN, put("/api/admin/users/" + id(emil) + "/approval")).andExpect(status().isNoContent());

        as(emil, get(toCarla)).andExpect(jsonPath("$.name").value("Test A.")).andExpect(jsonPath("$.messages", empty()));
        as(emil, json(post(toCarla), text("Darf ich etwas fragen?"))).andExpect(status().isCreated()).andExpect(jsonPath("$.fromMe").value(true));
        as(carla, get("/api/conversations")).andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].unread").value(1))
                .andExpect(jsonPath("$[0].messages[0].fromMe").value(false))
                .andExpect(jsonPath("$[0].messages[0].text").value("Darf ich etwas fragen?"));
        as(carla, post(toEmil + "/read")).andExpect(status().isNoContent());
        as(carla, get("/api/conversations")).andExpect(jsonPath("$[0].unread").value(0));
        as(carla, json(post(toEmil), text("Gerne!"))).andExpect(status().isCreated());
        as(carla, json(post(toEmil), text(" "))).andExpect(status().isBadRequest());
        as(emil, get(toCarla)).andExpect(jsonPath("$.messages[*].text", contains("Darf ich etwas fragen?", "Gerne!")));
        // nobody else sees it
        as(ISABELLA, get(toEmil)).andExpect(status().isForbidden());
        as(ADMIN, get("/api/conversations")).andExpect(status().isForbidden());
    }

    @Test
    void ratingIsShownInTheProfileAndReportToTheFamily() throws Exception {
        int visit = visitOfJames();
        as(JAMES, get("/api/requests/" + visit)).andExpect(jsonPath("$.rated").value(false))
                .andExpect(jsonPath("$.report.mood").value("good"));
        as(ISABELLA, get("/api/requests/" + visit)).andExpect(jsonPath("$.rated").value(true))
                .andExpect(jsonPath("$.report").value(nullValue()));

        String rating = "/api/requests/" + visit + "/rating", body = """
                {"stars":%d,"good":["patient"],"comment":"Privat","isPublic":false}""";
        as(ANNA, json(post(rating), body.formatted(3))).andExpect(status().isForbidden());
        as(JAMES, json(post(rating), body.formatted(6))).andExpect(status().isBadRequest());
        as(JAMES, json(post(rating), body.formatted(2))).andExpect(status().isNoContent());
        as(JAMES, json(post(rating), body.formatted(2))).andExpect(status().isConflict());
        as(JAMES, get("/api/requests/" + visit)).andExpect(jsonPath("$.rated").value(true));
        // 5, 5, 4 from the demo data and 2: only the public ones are shown, but all count
        as(JAMES, get("/api/helpers/" + id(ISABELLA))).andExpect(jsonPath("$.rating").value(4.0))
                .andExpect(jsonPath("$.reviewCount").value(4))
                .andExpect(jsonPath("$.reviews", hasSize(3)))
                .andExpect(jsonPath("$.reviews[0].author").value("Anna F."))
                .andExpect(jsonPath("$.reviews[0].good", contains("friendly", "listened")));
    }

    @Test
    void reportOnlyAfterTheVisitAndOnlyOnce() throws Exception {
        String body = """
                {"tookPlace":true,"stars":5,"mood":"mixed","food":null,"comment":"Franz war müde."}""";
        List<Integer> done = JsonPath.read(body(as(ISABELLA, get("/api/requests"))), "$[?(@.status == 'done' && @.rated == false)].id");
        String report = "/api/requests/" + done.getFirst() + "/report";
        as(THOMAS, json(post(report), body)).andExpect(status().isForbidden());
        as(ISABELLA, json(post(report), body)).andExpect(status().isNoContent());
        as(ISABELLA, json(post(report), body)).andExpect(status().isConflict());
        as(ANNA, get("/api/requests/" + done.getFirst())).andExpect(jsonPath("$.report.comment").value("Franz war müde."))
                .andExpect(jsonPath("$.report.food").value(nullValue()));

        List<Integer> planned = JsonPath.read(body(as(ISABELLA, get("/api/requests"))), "$[?(@.status == 'confirmed')].id");
        as(ISABELLA, json(post("/api/requests/" + planned.getFirst() + "/report"), body)).andExpect(status().isConflict());
    }

    private int visitOfJames() throws Exception {
        List<Integer> ids = JsonPath.read(body(as(JAMES, get("/api/requests"))), "$[?(@.status == 'done')].id");
        return ids.getFirst();
    }

    private String register(String email, String role) throws Exception {
        mvc.perform(json(post("/api/register").with(csrf()), """
                {"email":"%s","password":"%s","role":"%s","fullName":"Test Account"}""".formatted(email, PASSWORD, role)))
                .andExpect(status().isCreated());
        return email;
    }

    private void saveProfile(String email) throws Exception {
        when(geocoder.findArea(ADDRESS)).thenReturn(Optional.of(Geo.blurred(16.3738, 48.2085)));
        as(email, json(put("/api/me/volunteer-profile"), PROFILE.formatted(ADDRESS))).andExpect(status().isNoContent());
    }

    /** New cared person and an open request in a week */
    private int request(String email) throws Exception {
        when(geocoder.findArea(ADDRESS)).thenReturn(Optional.of(Geo.blurred(16.3738, 48.2085)));
        int person = JsonPath.read(body(as(email, json(post("/api/cared-persons"), """
                {"name":"Rosa","relation":"mother","address":"%s","district":"Wien-Mitte"}""".formatted(ADDRESS)))), "$.id");
        return JsonPath.read(body(as(email, json(post("/api/requests"), """
                {"caredPersonId":%d,"type":"company","title":"Spaziergang","date":"%s","start":"10:00","end":"11:00"}"""
                .formatted(person, LocalDate.now().plusDays(7))))), "$.id");
    }

    private MockHttpSession login(String email, String password, int expected) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/login").with(csrf()).param("email", email).param("password", password))
                .andExpect(status().is(expected)).andReturn().getRequest().getSession();
    }

    private static String text(String text) {
        return "{\"text\":\"" + text + "\"}";
    }

    private static String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }
}
