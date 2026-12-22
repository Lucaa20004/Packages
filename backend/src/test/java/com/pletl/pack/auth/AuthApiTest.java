package com.pletl.pack.auth;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.security.SecureRandom;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The login switched on, as when deployed. The password is random for every run. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext
class AuthApiTest {

    private static final String PASSWORD = random(18);

    @DynamicPropertySource
    static void login(DynamicPropertyRegistry registry) {
        registry.add("pletl.auth.enabled", () -> "true");
        registry.add("pletl.auth.password", () -> PASSWORD);
        registry.add("pletl.auth.secret", () -> random(48));
        registry.add("spring.datasource.url",
                () -> "jdbc:h2:mem:pletl-auth;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1");
    }

    private static String random(int bytes) {
        byte[] b = new byte[bytes];
        new SecureRandom().nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    @Autowired
    MockMvc mvc;

    private MvcResult login(String password, String ip) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .header("X-Forwarded-For", ip)
                        .content("{\"password\":\"" + password + "\"}"))
                .andReturn();
    }

    @Test
    void everyApiEndpointNeedsALogin() throws Exception {
        for (String path : new String[]{"/api/packages", "/api/routes", "/api/samples", "/api/packages/1", "/api/anything"}) {
            mvc.perform(get(path))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.error").value("auth.required"));
        }
        mvc.perform(post("/api/packages").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordIsRefused() throws Exception {
        MvcResult result = login("not-the-password", "10.0.0.1");
        assertThat(result.getResponse().getStatus()).isEqualTo(401);
        assertThat(result.getResponse().getContentAsString()).contains("auth.wrongPassword");
        assertThat(result.getResponse().getHeader("Set-Cookie")).isNull();
    }

    @Test
    void rightPasswordGivesASecureCookieThatOpensTheApi() throws Exception {
        MvcResult result = login(PASSWORD, "10.0.0.2");
        assertThat(result.getResponse().getStatus()).isEqualTo(204);
        String setCookie = result.getResponse().getHeader("Set-Cookie");
        assertThat(setCookie).contains("pletl_session=").contains("HttpOnly").contains("Secure").contains("SameSite=Strict");

        Cookie cookie = result.getResponse().getCookie(AuthService.COOKIE);
        mvc.perform(get("/api/packages").cookie(cookie)).andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.authRequired").value(true));
    }

    @Test
    void forgedOrBrokenCookiesAreRefused() throws Exception {
        Cookie good = login(PASSWORD, "10.0.0.3").getResponse().getCookie(AuthService.COOKIE);
        String[] parts = good.getValue().split("\\.");
        String longer = parts[0] + "." + (Long.parseLong(parts[1]) + 999_999) + "." + parts[2];
        for (String value : new String[]{longer, "v1.9999999999.abc", "garbage", "", parts[0] + "." + parts[1]}) {
            mvc.perform(get("/api/packages").cookie(new Cookie(AuthService.COOKIE, value)))
                    .andExpect(status().isUnauthorized());
        }
    }

    @Test
    void logoutClearsTheCookie() throws Exception {
        mvc.perform(post("/api/auth/logout"))
                .andExpect(status().isNoContent())
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("Max-Age=0")));
    }

    @Test
    void manyWrongPasswordsBlockThatAddressForAWhile() throws Exception {
        for (int i = 0; i < LoginThrottle.MAX_FAILURES; i++) {
            assertThat(login("wrong-" + i, "10.0.0.9").getResponse().getStatus()).isEqualTo(401);
        }
        MvcResult blocked = login(PASSWORD, "10.0.0.9");
        assertThat(blocked.getResponse().getStatus()).isEqualTo(429);
        assertThat(blocked.getResponse().getContentAsString()).contains("auth.tooManyAttempts");
        // Another address is not affected.
        assertThat(login(PASSWORD, "10.0.0.10").getResponse().getStatus()).isEqualTo(204);
    }

    @Test
    void securityHeadersAreSet() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cache-Control", "no-store"));
    }
}
