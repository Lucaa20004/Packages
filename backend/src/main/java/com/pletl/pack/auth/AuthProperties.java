package com.pletl.pack.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * Staff login settings. The password and the signing secret come from environment variables
 * (STAFF_PASSWORD, STAFF_SESSION_SECRET) and are never stored in the code or in Git.
 *
 * @param enabled      false only for local development on your own computer (profile "dev")
 * @param password     the shared staff password, at least 12 characters
 * @param secret       random key used to sign login cookies, at least 32 characters.
 *                     Changing it logs everybody out.
 * @param session      how long a login lasts without using the app
 * @param secureCookie send the cookie only over HTTPS (true when deployed)
 */
@ConfigurationProperties("pletl.auth")
public record AuthProperties(boolean enabled, String password, String secret, Duration session, boolean secureCookie) {

    public static final int MIN_PASSWORD = 12;
    public static final int MIN_SECRET = 32;

    public AuthProperties {
        if (session == null) {
            session = Duration.ofDays(7);
        }
        if (enabled) {
            // Fail closed: without proper settings the app refuses to start instead of running open.
            if (password == null || password.strip().length() < MIN_PASSWORD) {
                throw new IllegalStateException("Staff login is on but STAFF_PASSWORD is missing or shorter than "
                        + MIN_PASSWORD + " characters. Set it as an environment variable.");
            }
            if (secret == null || secret.length() < MIN_SECRET) {
                throw new IllegalStateException("Staff login is on but STAFF_SESSION_SECRET is missing or shorter than "
                        + MIN_SECRET + " characters. Set it as an environment variable.");
            }
        }
    }

    @Override
    public String toString() {
        return "AuthProperties[enabled=" + enabled + ", session=" + session + ", secureCookie=" + secureCookie + "]";
    }
}
