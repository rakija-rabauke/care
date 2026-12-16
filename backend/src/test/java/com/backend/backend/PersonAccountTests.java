package com.backend.backend;

import com.backend.backend.common.Geo;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Own accounts of persons with dementia */
class PersonAccountTests extends DemoAccountTests {
    private static final String PASSWORD = "geheim123", WALTER = "walter.b@beispiel.at", EVA = "eva@beispiel.at";

    @Test
    void demoAccountSeesTheVisitsAndTheFamily() throws Exception {
        as(EVA, get("/api/requests")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].title", hasItem("Brettspielabend mit Eva")))
                .andExpect(jsonPath("$[?(@.forPerson != 'Eva')]", empty()));
        as(EVA, get("/api/me")).andExpect(jsonPath("$.familyContact.name").value("James S."))
                .andExpect(jsonPath("$.familyContact.phone").value("0732 000000"));
        as(JAMES, get("/api/cared-persons")).andExpect(jsonPath("$[?(@.name == 'Eva')].accountEmail", contains(EVA)));
        as(JAMES, get("/api/me")).andExpect(jsonPath("$.familyContact").value(nullValue()));
    }

    @Test
    void relativeCreatesAnAccount() throws Exception {
        int person = addPerson(WALTER, "Maria");
        account(HttpMethod.POST, ANNA, person, "maria@b.at", PASSWORD).andExpect(status().isForbidden());
        account(HttpMethod.POST, ISABELLA, person, "maria@b.at", PASSWORD).andExpect(status().isForbidden());
        account(HttpMethod.POST, WALTER, person, "maria@b.at", "kurz").andExpect(status().isBadRequest());
        account(HttpMethod.POST, WALTER, person, JAMES, PASSWORD).andExpect(status().isConflict());
        account(HttpMethod.POST, WALTER, person, "maria@b.at", PASSWORD).andExpect(status().isNoContent());
        // a person has only one account
        account(HttpMethod.POST, WALTER, person, "maria2@b.at", PASSWORD).andExpect(status().isConflict());
        as(WALTER, get("/api/cared-persons")).andExpect(jsonPath("$[?(@.name == 'Maria')].accountEmail", contains("maria@b.at")));

        mvc.perform(post("/api/login").with(csrf()).param("email", "maria@b.at").param("password", PASSWORD))
                .andExpect(status().isNoContent());
        as("maria@b.at", get("/api/me")).andExpect(jsonPath("$.role").value("self"));
        requestFor(WALTER, person);
        as("maria@b.at", get("/api/requests")).andExpect(jsonPath("$[*].title", contains("Spaziergang")));
    }

    @Test
    void relativeConnectsAnExistingAccount() throws Exception {
        int person = addPerson(WALTER, "Karl");
        register("karl@b.at", "self");
        register("helfer@b.at", "volunteer");
        as("karl@b.at", get("/api/me")).andExpect(jsonPath("$.familyContact").value(nullValue()));

        account(HttpMethod.PUT, WALTER, person, "karl@b.at", "falsch123").andExpect(status().isBadRequest());
        account(HttpMethod.PUT, WALTER, person, "niemand@b.at", PASSWORD).andExpect(status().isBadRequest());
        account(HttpMethod.PUT, WALTER, person, "helfer@b.at", PASSWORD).andExpect(status().isBadRequest());
        account(HttpMethod.PUT, ANNA, person, "karl@b.at", PASSWORD).andExpect(status().isForbidden());
        account(HttpMethod.PUT, WALTER, person, "karl@b.at", PASSWORD).andExpect(status().isNoContent());

        int other = addPerson(WALTER, "Fritz");
        account(HttpMethod.PUT, WALTER, other, "karl@b.at", PASSWORD).andExpect(status().isConflict());

        as("karl@b.at", get("/api/me")).andExpect(jsonPath("$.familyContact.name").value("Walter B."))
                .andExpect(jsonPath("$.familyContact.phone").value(nullValue()));
        phone(WALTER, "keine Nummer").andExpect(status().isBadRequest());
        phone("karl@b.at", "0732 111111").andExpect(status().isForbidden());
        phone(WALTER, "+43 732 111111").andExpect(status().isNoContent());
        as("karl@b.at", get("/api/me")).andExpect(jsonPath("$.familyContact.phone").value("+43 732 111111"));
        phone(WALTER, "").andExpect(status().isNoContent());
        as(WALTER, get("/api/me")).andExpect(jsonPath("$.phone").value(nullValue()));
    }

    private ResultActions phone(String email, String phone) throws Exception {
        return as(email, json(put("/api/me/phone"), "{\"phone\":\"%s\"}".formatted(phone)));
    }

    private ResultActions account(HttpMethod method, String as, int person, String email, String password) throws Exception {
        return as(as, json(request(method, "/api/cared-persons/" + person + "/account"), """
                {"email":"%s","password":"%s"}""".formatted(email, password)));
    }

    private void register(String email, String role) throws Exception {
        mvc.perform(json(post("/api/register"), """
                {"email":"%s","password":"%s","role":"%s","fullName":"Test"}""".formatted(email, PASSWORD, role)).with(csrf()))
                .andExpect(status().isCreated());
    }

    private int addPerson(String email, String name) throws Exception {
        when(geocoder.findArea(any())).thenReturn(Optional.of(Geo.blurred(14.3195, 48.3366)));
        return JsonPath.read(as(email, json(post("/api/cared-persons"), """
                {"name":"%s","relation":"other","address":"Testweg 1, 4040 Linz","district":"Linz"}""".formatted(name)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
    }

    private void requestFor(String email, int person) throws Exception {
        as(email, json(post("/api/requests"), """
                {"caredPersonId":%d,"type":"company","title":"Spaziergang","note":"","date":"%s","start":"10:00","end":"11:00"}"""
                .formatted(person, LocalDate.now(ZoneId.of("Europe/Vienna")).plusDays(7)))).andExpect(status().isCreated());
    }
}
