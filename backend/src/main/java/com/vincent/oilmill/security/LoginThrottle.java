package com.vincent.oilmill.security;

import com.vincent.oilmill.web.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Slows password guessing on staff logins: 5 wrong attempts lock that login for 15 minutes. */
@Component
public class LoginThrottle {
    private static final int MAX_FAILS = 5;
    private static final Duration LOCK = Duration.ofMinutes(15);
    private record Fails(int count, Instant since) {}
    private final Map<String, Fails> fails = new ConcurrentHashMap<>();

    public void check(String key) {
        Fails f = fails.get(key);
        if (f != null && f.count() >= MAX_FAILS && f.since().plus(LOCK).isAfter(Instant.now())) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many wrong attempts. Please try again in 15 minutes.");
        }
    }

    public void failed(String key) {
        if (fails.size() > 10_000) fails.values().removeIf(x -> x.since().plus(LOCK).isBefore(Instant.now()));
        fails.merge(key, new Fails(1, Instant.now()), (old, n) ->
                old.since().plus(LOCK).isBefore(Instant.now()) ? n : new Fails(old.count() + 1, old.since()));
    }

    public void succeeded(String key) {
        fails.remove(key);
    }
}
