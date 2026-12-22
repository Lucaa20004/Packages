package com.pletl.pack.auth;

import com.pletl.pack.common.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    public record LoginRequest(String password) {
    }

    /** authRequired is false only in local development. */
    public record Me(boolean authenticated, boolean authRequired) {
    }

    private final AuthProperties properties;
    private final AuthService auth;

    public AuthController(AuthProperties properties, AuthService auth) {
        this.properties = properties;
        this.auth = auth;
    }

    @GetMapping("/me")
    public Me me(HttpServletRequest request) {
        if (!properties.enabled()) {
            return new Me(true, false);
        }
        if (auth.currentSession(request) == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "auth.required", null, null);
        }
        return new Me(true, true);
    }

    @PostMapping("/login")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void login(@RequestBody(required = false) LoginRequest body, HttpServletRequest request,
                      HttpServletResponse response) {
        if (!properties.enabled()) {
            return;
        }
        String address = AuthService.clientAddress(request);
        if (auth.throttle().blocked(address)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "auth.tooManyAttempts",
                    Map.of("minutes", LoginThrottle.WINDOW.toMinutes()), null);
        }
        if (body == null || !SessionTokens.samePassword(body.password(), properties.password())) {
            auth.throttle().failed(address);
            log.warn("Wrong staff password from {}", address);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "auth.wrongPassword", null,
                    Map.of("password", "auth.wrongPassword"));
        }
        auth.throttle().succeeded(address);
        auth.startSession(response);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletResponse response) {
        auth.endSession(response);
    }
}
