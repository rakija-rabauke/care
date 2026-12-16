package com.backend.backend;

import com.backend.backend.user.AppUser;
import com.backend.backend.user.Role;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Chat between the users and the C.A.R.E. team */
@Transactional
class SupportTests extends DemoAccountTests {
    private static final String ORG = "neu@beispiel.at", SELF = "self@b.at";

    @Autowired
    private EntityManager em;

    @Test
    void teamStartsAChatAndTheUserAnswers() throws Exception {
        String james = "/api/admin/support/" + id(JAMES);
        as(ADMIN, get(james)).andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
        as(ADMIN, json(post(james), text(" Willkommen "))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.fromTeam").value(true))
                .andExpect(jsonPath("$.text").value("Willkommen"))
                .andExpect(jsonPath("$.read").value(false));

        as(JAMES, json(post("/api/support"), text("Danke"))).andExpect(status().isCreated())
                .andExpect(jsonPath("$.fromTeam").value(false));
        as(JAMES, get("/api/support")).andExpect(jsonPath("$[*].text", contains("Willkommen", "Danke")));
        as(ADMIN, get(james)).andExpect(jsonPath("$[*].text", contains("Willkommen", "Danke")));
        // nobody else sees it
        as(ANNA, get("/api/support")).andExpect(jsonPath("$", empty()));
    }

    @Test
    void everySideOnlyMarksTheMessagesOfTheOtherOneAsRead() throws Exception {
        String james = "/api/admin/support/" + id(JAMES);
        as(JAMES, json(post("/api/support"), text("Frage"))).andExpect(status().isCreated());
        as(ADMIN, json(post(james), text("Antwort"))).andExpect(status().isCreated());

        as(JAMES, post("/api/support/read")).andExpect(status().isNoContent());
        as(ADMIN, get("/api/admin/support")).andExpect(jsonPath("$[0].unread").value(1));
        as(ADMIN, post(james + "/read")).andExpect(status().isNoContent());
        as(ADMIN, get("/api/admin/support")).andExpect(jsonPath("$[0].unread").value(0));
    }

    @Test
    void readMessagesAreShownAsRead() throws Exception {
        as(ADMIN, json(post("/api/admin/support/" + id(JAMES)), text("Hallo"))).andExpect(status().isCreated());
        as(JAMES, post("/api/support/read")).andExpect(status().isNoContent());
        em.clear(); // every request has its own persistence context in the real app
        as(JAMES, get("/api/support")).andExpect(jsonPath("$[0].read").value(true));
    }

    @Test
    void teamSeesTheNewestConversationFirst() throws Exception {
        as(JAMES, json(post("/api/support"), text("Eins"))).andExpect(status().isCreated());
        as(ISABELLA, json(post("/api/support"), text("Zwei"))).andExpect(status().isCreated());
        as(JAMES, json(post("/api/support"), text("Drei"))).andExpect(status().isCreated());
        as(ADMIN, get("/api/admin/support")).andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].userId").value(id(JAMES)))
                .andExpect(jsonPath("$[0].fullName").value("James S."))
                .andExpect(jsonPath("$[0].role").value("relative"))
                .andExpect(jsonPath("$[0].blocked").value(false))
                .andExpect(jsonPath("$[0].lastText").value("Drei"))
                .andExpect(jsonPath("$[0].lastAt").isNotEmpty())
                .andExpect(jsonPath("$[0].unread").value(2))
                .andExpect(jsonPath("$[1].lastText").value("Zwei"));
    }

    @Test
    void organisationsCanAskBeforeTheirApproval() throws Exception {
        as(ORG, get("/api/me")).andExpect(jsonPath("$.approved").value(false));
        as(ORG, json(post("/api/support"), text("Wann werden wir freigegeben?"))).andExpect(status().isCreated());
        as(ORG, get("/api/support")).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void demoOrganisationsCanLogIn() throws Exception {
        for (String email : new String[]{"organisation@beispiel.at", ORG}) {
            mvc.perform(post("/api/login").with(csrf()).param("email", email).param("password", "demo1234")).andExpect(status().isNoContent());
        }
        as("organisation@beispiel.at", get("/api/me")).andExpect(jsonPath("$.approved").value(true))
                .andExpect(jsonPath("$.role").value("organisation"));
    }

    @Test
    void onlyTheRightRolesHaveAccess() throws Exception {
        users.save(new AppUser(SELF, "", Role.self, "Rosa W."));
        as(SELF, get("/api/support")).andExpect(status().isForbidden());
        as(ADMIN, get("/api/support")).andExpect(status().isForbidden());
        as(JAMES, get("/api/admin/support")).andExpect(status().isForbidden());
        as(JAMES, get("/api/admin/support/" + id(ANNA))).andExpect(status().isForbidden());
        mvc.perform(get("/api/support")).andExpect(status().isUnauthorized());
        // no chat with unknown users and with roles that cannot answer
        as(ADMIN, get("/api/admin/support/999999")).andExpect(status().isNotFound());
        as(ADMIN, json(post("/api/admin/support/" + id(SELF)), text("Hallo"))).andExpect(status().isNotFound());
        as(ADMIN, json(post("/api/admin/support/" + id(ADMIN)), text("Hallo"))).andExpect(status().isNotFound());
    }

    @Test
    void textIsChecked() throws Exception {
        as(JAMES, json(post("/api/support"), text(" "))).andExpect(status().isBadRequest());
        as(JAMES, json(post("/api/support"), text("a".repeat(4001)))).andExpect(status().isBadRequest());
        as(JAMES, json(post("/api/support"), text("a".repeat(4000)))).andExpect(status().isCreated());
    }

    private static String text(String text) {
        return "{\"text\":\"" + text + "\"}";
    }
}
