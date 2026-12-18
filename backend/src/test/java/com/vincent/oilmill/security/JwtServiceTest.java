package com.vincent.oilmill.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {
    private static final String SECRET = "x".repeat(64);
    private final JwtService jwt = new JwtService(SECRET, 12, 30);

    @Test
    void customerTokenCarriesCustomerRoleOnly() {
        JwtService.Principal p = jwt.verify(jwt.issueCustomer(42));
        assertEquals("42", p.subject());
        assertEquals(JwtService.CUSTOMER, p.role());
    }

    @Test
    void adminTokenCarriesAdminRole() {
        JwtService.Principal p = jwt.verify(jwt.issueStaff(7, 3));
        assertEquals("7", p.subject());
        assertEquals(3, p.version());
        assertEquals(JwtService.ADMIN, p.role());
    }

    @Test
    void tokenFromAnotherSecretIsRejected() {
        String foreign = new JwtService("y".repeat(64), 12, 30).issueSuperAdmin("superadmin");
        assertNull(jwt.verify(foreign));
        assertNull(jwt.verify("not.a.token"));
    }
}
