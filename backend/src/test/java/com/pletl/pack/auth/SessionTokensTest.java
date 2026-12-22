package com.pletl.pack.auth;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SessionTokensTest {

    private static final Instant NOW = Instant.parse("2026-12-22T10:00:00Z");
    private final String secret = UUID.randomUUID() + "-" + UUID.randomUUID();

    private SessionTokens at(Instant now) {
        return new SessionTokens(secret, Clock.fixed(now, ZoneOffset.UTC));
    }

    @Test
    void validTokenIsAcceptedUntilItExpires() {
        String token = at(NOW).issue(NOW.plus(Duration.ofDays(7)));
        assertThat(at(NOW).verify(token)).isEqualTo(NOW.plus(Duration.ofDays(7)));
        assertThat(at(NOW.plus(Duration.ofDays(6))).verify(token)).isNotNull();
        assertThat(at(NOW.plus(Duration.ofDays(7))).verify(token)).isNull();
    }

    @Test
    void tokenFromAnotherSecretIsRefused() {
        String token = new SessionTokens("another-secret-that-is-long-enough-123", Clock.systemUTC())
                .issue(NOW.plus(Duration.ofDays(1)));
        assertThat(at(NOW).verify(token)).isNull();
    }

    @Test
    void passwordComparison() {
        assertThat(SessionTokens.samePassword("correct horse battery", "correct horse battery")).isTrue();
        assertThat(SessionTokens.samePassword("correct horse batter", "correct horse battery")).isFalse();
        assertThat(SessionTokens.samePassword(null, "correct horse battery")).isFalse();
    }

    @Test
    void appRefusesToStartWithLoginOnButWeakSettings() {
        Duration week = Duration.ofDays(7);
        assertThatThrownBy(() -> new AuthProperties(true, null, secret, week, true))
                .hasMessageContaining("STAFF_PASSWORD");
        assertThatThrownBy(() -> new AuthProperties(true, "short", secret, week, true))
                .hasMessageContaining("STAFF_PASSWORD");
        assertThatThrownBy(() -> new AuthProperties(true, "long enough password", "short", week, true))
                .hasMessageContaining("STAFF_SESSION_SECRET");
        assertThat(new AuthProperties(false, null, null, null, false).session()).isEqualTo(week);
        assertThat(new AuthProperties(true, "long enough password", secret, week, true).toString())
                .doesNotContain("long enough password").doesNotContain(secret);
    }
}
