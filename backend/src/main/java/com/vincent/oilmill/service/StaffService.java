package com.vincent.oilmill.service;

import com.vincent.oilmill.model.StaffUser;
import com.vincent.oilmill.repo.StaffUserRepository;
import com.vincent.oilmill.security.JwtService;
import com.vincent.oilmill.security.LoginThrottle;
import com.vincent.oilmill.web.ApiException;
import com.vincent.oilmill.web.dto.StaffDtos.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.List;

/**
 * Admin logins (stored in the database, managed by the super admin) and the hidden super admin
 * (username/password from SUPERADMIN_USERNAME / SUPERADMIN_PASSWORD, so it can never be locked out or deleted).
 */
@Service
public class StaffService implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(StaffService.class);
    private static final String DEV_SUPER_PASSWORD = "Super@12345";
    private static final String DEV_ADMIN_PASSWORD = "Oil@12345";
    /** The local-development JWT secret in application.properties. Any other value means a real deployment. */
    private static final String DEV_JWT_PREFIX = "change-me-";

    private final StaffUserRepository staff;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final LoginThrottle throttle;
    private final String firstAdminUser;
    private final String firstAdminPass;
    private final String superUser;
    private final String superPass;
    private final String dummyHash;

    public StaffService(StaffUserRepository staff, PasswordEncoder encoder, JwtService jwt, LoginThrottle throttle,
                        @Value("${app.admin.username}") String firstAdminUser,
                        @Value("${app.admin.password}") String firstAdminPass,
                        @Value("${app.superadmin.username}") String superUser,
                        @Value("${app.superadmin.password}") String superPass,
                        @Value("${app.jwt.secret}") String jwtSecret) {
        // The code is public, so the development passwords are public too. A real deployment (its own JWT_SECRET)
        // must not start with them, or anyone could log in as the owner.
        if (!jwtSecret.startsWith(DEV_JWT_PREFIX)) {
            if (DEV_SUPER_PASSWORD.equals(superPass)) {
                throw new IllegalStateException("SUPERADMIN_PASSWORD is still the public development default. Set your own before starting.");
            }
            if (DEV_ADMIN_PASSWORD.equals(firstAdminPass)) {
                throw new IllegalStateException("ADMIN_PASSWORD is still the public development default. Set your own before starting.");
            }
        }
        this.staff = staff;
        this.encoder = encoder;
        this.jwt = jwt;
        this.throttle = throttle;
        this.firstAdminUser = firstAdminUser;
        this.firstAdminPass = firstAdminPass;
        this.superUser = superUser;
        this.superPass = superPass;
        this.dummyHash = encoder.encode("no-such-admin-" + System.nanoTime());
    }

    /** First start: turn ADMIN_USERNAME / ADMIN_PASSWORD into the first admin account, so the existing login keeps working. */
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (staff.count() == 0 && !firstAdminUser.isBlank() && !firstAdminPass.isBlank()) {
            StaffUser s = new StaffUser();
            s.username = firstAdminUser.trim();
            s.name = "Mill admin";
            s.passwordHash = encoder.encode(firstAdminPass);
            staff.save(s);
            log.info("Created first admin account '{}' from ADMIN_USERNAME", s.username);
        }
        if (DEV_SUPER_PASSWORD.equals(superPass)) {
            log.warn("Super admin is using the default development password. Set SUPERADMIN_PASSWORD before going live.");
        }
    }

    public StaffSession adminLogin(String username, String password) {
        String key = "admin:" + username.trim().toLowerCase();
        throttle.check(key);
        StaffUser s = staff.findByUsernameIgnoreCase(username.trim()).orElse(null);
        boolean ok = encoder.matches(password, s != null ? s.passwordHash : dummyHash) && s != null;
        if (!ok) {
            throttle.failed(key);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong username or password");
        }
        if (!s.active) {
            throw new ApiException(HttpStatus.FORBIDDEN, "This login has been turned off. Please contact the owner.");
        }
        throttle.succeeded(key);
        s.lastLoginAt = Instant.now();
        staff.save(s);
        return new StaffSession(jwt.issueStaff(s.id, s.tokenVersion), s.username, s.name, JwtService.ADMIN);
    }

    public StaffSession superLogin(String username, String password) {
        String key = "super";
        throttle.check(key);
        boolean ok = constEq(username.trim(), superUser) & constEq(password, superPass) && !superPass.isBlank();
        if (!ok) {
            throttle.failed(key);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong username or password");
        }
        throttle.succeeded(key);
        log.info("Super admin logged in");
        return new StaffSession(jwt.issueSuperAdmin(superUser), superUser, "Super admin", JwtService.SUPER_ADMIN);
    }

    // ---- team management (super admin only) ----

    public List<StaffUser> list() {
        return staff.findAllByOrderByCreatedAtAsc();
    }

    @Transactional
    public StaffUser create(NewAdmin n) {
        String username = n.username().trim();
        if (staff.existsByUsernameIgnoreCase(username) || username.equalsIgnoreCase(superUser)) {
            throw new ApiException(HttpStatus.CONFLICT, "That username is already taken");
        }
        StaffUser s = new StaffUser();
        s.username = username;
        s.name = n.name().trim();
        s.passwordHash = encoder.encode(n.password());
        return staff.save(s);
    }

    @Transactional
    public StaffUser update(long id, UpdateAdmin u) {
        StaffUser s = find(id);
        if (u.name() != null && !u.name().isBlank()) s.name = u.name().trim();
        if (u.active() != null && u.active() != s.active) {
            s.active = u.active();
            if (!s.active) s.tokenVersion++; // log them out everywhere
        }
        return staff.save(s);
    }

    @Transactional
    public void resetPassword(long id, String password) {
        StaffUser s = find(id);
        s.passwordHash = encoder.encode(password);
        s.tokenVersion++; // old sessions stop working
        staff.save(s);
    }

    @Transactional
    public void delete(long id) {
        staff.delete(find(id));
    }

    private StaffUser find(long id) {
        return staff.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Admin not found"));
    }

    private static boolean constEq(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
