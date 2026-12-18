package com.vincent.oilmill.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The repo is public, so a real deployment must never start with the published development passwords. */
class StaffServiceGuardTest {

    private static final String REAL_SECRET = "a-real-production-secret-that-is-long-enough-to-pass-the-64-character-check";

    @Test
    void refusesTheDefaultSuperAdminPasswordInProduction() {
        assertThatThrownBy(() -> new StaffService(null, null, null, null, "admin", "Own-Strong-Pass1", "owner", "Super@12345", REAL_SECRET))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("SUPERADMIN_PASSWORD");
    }

    @Test
    void refusesTheDefaultAdminPasswordInProduction() {
        assertThatThrownBy(() -> new StaffService(null, null, null, null, "admin", "Oil@12345", "owner", "Own-Strong-Pass2", REAL_SECRET))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_PASSWORD");
    }
}
