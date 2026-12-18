package com.vincent.oilmill.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Set;

/**
 * Signs and checks login tokens. Every token carries one role:
 * SUPER_ADMIN (hidden owner login), ADMIN (mill staff) or CUSTOMER (shopper).
 * The filter grants only what the role allows, so a customer token can never open the admin API.
 */
@Service
public class JwtService {
    public static final String SUPER_ADMIN = "SUPER_ADMIN";
    public static final String ADMIN = "ADMIN";
    public static final String CUSTOMER = "CUSTOMER";
    private static final Set<String> ROLES = Set.of(SUPER_ADMIN, ADMIN, CUSTOMER);

    /** Who a valid token belongs to. ADMIN: subject = staff id, version = staff tokenVersion. CUSTOMER: subject = customer id. */
    public record Principal(String subject, String role, int version) {}

    private final SecretKey key;
    private final Duration adminTtl;
    private final Duration customerTtl;

    public JwtService(@Value("${app.jwt.secret}") String secret,
                      @Value("${app.jwt.ttl-hours}") long ttlHours,
                      @Value("${app.jwt.customer-ttl-days:30}") long customerTtlDays) {
        if (secret.length() < 64) {
            throw new IllegalStateException("JWT_SECRET must be at least 64 characters");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.adminTtl = Duration.ofHours(ttlHours);
        this.customerTtl = Duration.ofDays(customerTtlDays);
    }

    /** Mill admin (staff account). */
    public String issueStaff(long staffId, int tokenVersion) {
        return sign(Long.toString(staffId), ADMIN, tokenVersion, adminTtl);
    }

    /** Hidden super admin. */
    public String issueSuperAdmin(String username) {
        return sign(username, SUPER_ADMIN, 0, adminTtl);
    }

    /** Customer token (stays logged in for a month on their own device). */
    public String issueCustomer(long customerId) {
        return sign(Long.toString(customerId), CUSTOMER, 0, customerTtl);
    }

    private String sign(String subject, String role, int version, Duration ttl) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(subject)
                .claim("role", role)
                .claim("v", version)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(ttl)))
                .signWith(key)
                .compact();
    }

    /** Returns who the token belongs to, or null when it is invalid, expired or has no known role. */
    public Principal verify(String token) {
        try {
            Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            String role = c.get("role", String.class);
            if (!ROLES.contains(role)) return null;
            Integer v = c.get("v", Integer.class);
            return new Principal(c.getSubject(), role, v == null ? 0 : v);
        } catch (Exception e) {
            return null;
        }
    }
}
