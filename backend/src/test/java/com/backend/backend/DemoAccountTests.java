package com.backend.backend;

import com.backend.backend.person.Geocoder;
import com.backend.backend.security.CurrentUser;
import com.backend.backend.user.AppUser;
import com.backend.backend.user.AppUserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

/** Uses the demo accounts, so the demo data is tested as well */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
abstract class DemoAccountTests {
    static final String JAMES = "james.s@beispiel.at", ANNA = "anna.f@beispiel.at", ADMIN = "admin@beispiel.at";
    static final String ISABELLA = "isabella.m@beispiel.at", THOMAS = "thomas.k@beispiel.at";

    @Autowired
    MockMvc mvc;
    @Autowired
    AppUserRepository users;
    @MockitoBean
    Geocoder geocoder;

    MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    ResultActions as(String email, MockHttpServletRequestBuilder request) throws Exception {
        AppUser account = users.findByEmail(email).orElseThrow();
        return mvc.perform(request.with(csrf()).with(user(new CurrentUser(account.getId(), email, "", account.getRole(), false))));
    }

    long id(String email) {
        return users.findByEmail(email).orElseThrow().getId();
    }
}
