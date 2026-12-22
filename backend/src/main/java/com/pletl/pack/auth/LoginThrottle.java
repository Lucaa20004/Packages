package com.pletl.pack.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Slows down password guessing: after {@link #MAX_FAILURES} wrong passwords from one address
 * within {@link #WINDOW}, that address must wait until the window has passed.
 * Kept in memory per server instance; the long password requirement does the rest.
 */
public final class LoginThrottle {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);
    private static final int MAX_TRACKED = 10_000;

    private final Clock clock;
    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    public LoginThrottle(Clock clock) {
        this.clock = clock;
    }

    public boolean blocked(String address) {
        Deque<Instant> list = failures.get(address);
        if (list == null) {
            return false;
        }
        synchronized (list) {
            prune(list);
            return list.size() >= MAX_FAILURES;
        }
    }

    public void failed(String address) {
        if (failures.size() > MAX_TRACKED) {
            failures.clear();
        }
        Deque<Instant> list = failures.computeIfAbsent(address, a -> new ArrayDeque<>());
        synchronized (list) {
            prune(list);
            list.addLast(clock.instant());
        }
    }

    public void succeeded(String address) {
        failures.remove(address);
    }

    private void prune(Deque<Instant> list) {
        Instant cutoff = clock.instant().minus(WINDOW);
        while (!list.isEmpty() && list.peekFirst().isBefore(cutoff)) {
            list.removeFirst();
        }
    }
}
