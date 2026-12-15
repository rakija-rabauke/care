package com.backend.backend;

import com.backend.backend.security.CurrentUser;
import com.backend.backend.user.AppUser;
import com.backend.backend.user.AppUserRepository;
import com.backend.backend.user.Role;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthTests {
    private static final String PASSWORD = "test1234";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private AppUserRepository users;

    @Test
    void registerLoginMeLogout() throws Exception {
        register("a@b.at", PASSWORD, "relative").andExpect(status().isCreated());

        MockHttpSession session = login("a@b.at", PASSWORD, 204);
        mvc.perform(get("/api/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("a@b.at"))
                .andExpect(jsonPath("$.role").value("relative"))
                .andExpect(jsonPath("$.approved").value(true))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        mvc.perform(post("/api/logout").session(session).with(csrf())).andExpect(status().isOk());
        assertTrue(session.isInvalid());
        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void newVolunteersAreNotApproved() throws Exception {
        register("v@b.at", PASSWORD, "volunteer").andExpect(status().isCreated())
                .andExpect(jsonPath("$.approved").value(false));
    }

    @Test
    void wrongPasswordIsRejected() throws Exception {
        register("a@b.at", PASSWORD, "relative").andExpect(status().isCreated());
        login("a@b.at", "wrong1234", 401);
        login("unknown@b.at", PASSWORD, 401);
    }

    @Test
    void duplicateEmailIsRejected() throws Exception {
        register("a@b.at", PASSWORD, "relative").andExpect(status().isCreated());
        register("A@B.at", PASSWORD, "volunteer").andExpect(status().isConflict());
    }

    @Test
    void organisationsRegisterWithoutApproval() throws Exception {
        register("org@b.at", PASSWORD, "organisation").andExpect(status().isCreated())
                .andExpect(jsonPath("$.approved").value(false));
        login("org@b.at", PASSWORD, 204);
    }

    @Test
    void nobodyRegistersAsAdmin() throws Exception {
        register("admin@b.at", PASSWORD, "admin").andExpect(status().isBadRequest());
    }

    @Test
    void newVolunteersCannotSeeRequests() throws Exception {
        register("v@b.at", PASSWORD, "volunteer").andExpect(status().isCreated());
        MockHttpSession session = login("v@b.at", PASSWORD, 204);
        mvc.perform(get("/api/nearby").session(session)).andExpect(status().isForbidden());
    }

    @Test
    void blockedUsersLearnAboutTheBlockOnlyWithTheRightPassword() throws Exception {
        register("a@b.at", PASSWORD, "relative").andExpect(status().isCreated());
        block("a@b.at");
        login("a@b.at", "wrong1234", 401);
        login("a@b.at", PASSWORD, 423);
    }

    @Test
    void blockingEndsTheRunningSession() throws Exception {
        register("a@b.at", PASSWORD, "relative").andExpect(status().isCreated());
        MockHttpSession session = login("a@b.at", PASSWORD, 204);
        block("a@b.at");
        mvc.perform(get("/api/me").session(session)).andExpect(status().isUnauthorized());
        assertTrue(session.isInvalid());
    }

    @Test
    void unblockedUsersCanLogInAgain() throws Exception {
        register("a@b.at", PASSWORD, "relative").andExpect(status().isCreated());
        block("a@b.at");
        AppUser user = users.findByEmail("a@b.at").orElseThrow();
        user.unblock();
        users.saveAndFlush(user);
        login("a@b.at", PASSWORD, 204);
    }

    @Test
    void passwordLimitCountsBytes() throws Exception {
        register("a@b.at", "ä".repeat(37), "relative").andExpect(status().isBadRequest());
        register("a@b.at", "ä".repeat(36), "relative").andExpect(status().isCreated());
    }

    @Test
    void postWithoutCsrfTokenIsRejected() throws Exception {
        mvc.perform(post("/api/login").param("email", "a@b.at").param("password", PASSWORD))
                .andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @EnumSource(Role.class)
    void onlyAdminsUseTheAdminArea(Role role) throws Exception {
        mvc.perform(get("/api/admin/users").with(user(new CurrentUser(1L, "me@b.at", "", role, false))))
                .andExpect(role == Role.admin ? status().isOk() : status().isForbidden());
    }

    private ResultActions register(String email, String password, String role) throws Exception {
        return mvc.perform(post("/api/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("""
                {"email":"%s","password":"%s","role":"%s","fullName":"Test A"}""".formatted(email, password, role)));
    }

    private void block(String email) {
        AppUser user = users.findByEmail(email).orElseThrow();
        user.block();
        users.saveAndFlush(user);
    }

    private MockHttpSession login(String email, String password, int expected) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/login").with(csrf()).param("email", email).param("password", password))
                .andExpect(status().is(expected))
                .andReturn().getRequest().getSession();
    }
}
