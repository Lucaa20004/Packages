package com.pletl.pack.auth;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/** Issues, reads and clears the login cookie. */
@Service
public class AuthService {

    public static final String COOKIE = "pletl_session";

    private final AuthProperties properties;
    private final Clock clock;
    private final SessionTokens tokens;
    private final LoginThrottle throttle;

    public AuthService(AuthProperties properties, Clock clock) {
        this.properties = properties;
        this.clock = clock;
        this.tokens = properties.enabled() ? new SessionTokens(properties.secret(), clock) : null;
        this.throttle = new LoginThrottle(clock);
    }

    LoginThrottle throttle() {
        return throttle;
    }

    /** @return when the current login expires, or null when not logged in */
    public Instant currentSession(HttpServletRequest request) {
        if (request.getCookies() == null || tokens == null) {
            return null;
        }
        for (Cookie cookie : request.getCookies()) {
            if (COOKIE.equals(cookie.getName())) {
                return tokens.verify(cookie.getValue());
            }
        }
        return null;
    }

    public void startSession(HttpServletResponse response) {
        Instant expires = clock.instant().plus(properties.session());
        setCookie(response, tokens.issue(expires), properties.session());
    }

    /** Keeps active staff logged in: renews the cookie once half of its time has passed. */
    public void renewIfOld(Instant expires, HttpServletResponse response) {
        Duration left = Duration.between(clock.instant(), expires);
        if (left.compareTo(properties.session().dividedBy(2)) < 0) {
            startSession(response);
        }
    }

    public void endSession(HttpServletResponse response) {
        setCookie(response, "", Duration.ZERO);
    }

    private void setCookie(HttpServletResponse response, String value, Duration maxAge) {
        ResponseCookie cookie = ResponseCookie.from(COOKIE, value)
                .httpOnly(true)
                .secure(properties.secureCookie())
                .sameSite("Strict")
                .path("/")
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    /** The visitor's address. Behind Vercel the first X-Forwarded-For entry is the real client. */
    static String clientAddress(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].strip();
        }
        return request.getRemoteAddr();
    }
}
