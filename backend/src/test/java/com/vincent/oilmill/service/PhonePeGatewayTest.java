package com.vincent.oilmill.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** Expected hash computed independently: printf 'mill_hook:S3cret!pass' | openssl dgst -sha256 */
class PhonePeGatewayTest {
    private static final String HASH = "eb18af7247d55283e925db57bb47912e1ad98e4f7e879070e0aebdbeaff87d32";

    private final PhonePeGateway gw = new PhonePeGateway("CLIENT", "SECRET", "1", "sandbox",
            "mill_hook", "S3cret!pass", false, new ObjectMapper());

    @Test
    void webhookAuth() {
        assertTrue(gw.webhookAuthValid(HASH));
        assertTrue(gw.webhookAuthValid(HASH.toUpperCase()));
        assertTrue(gw.webhookAuthValid("SHA256 " + HASH));
        assertFalse(gw.webhookAuthValid(HASH.substring(1) + "0"));
        assertFalse(gw.webhookAuthValid(""));
        assertFalse(gw.webhookAuthValid(null));
    }

    @Test
    void webhookRejectedWhenNotConfigured() {
        PhonePeGateway bare = new PhonePeGateway("CLIENT", "SECRET", "1", "sandbox", "", "", false, new ObjectMapper());
        assertFalse(bare.webhookAuthValid(HASH));
    }

    @Test
    void paymentModes() {
        assertEquals("upi", PhonePeGateway.method("UPI_INTENT"));
        assertEquals("upi", PhonePeGateway.method("UPI_QR"));
        assertEquals("upi", PhonePeGateway.method("UPI_COLLECT"));
        assertEquals("card", PhonePeGateway.method("CARD"));
        assertEquals("netbanking", PhonePeGateway.method("NET_BANKING"));
        assertNull(PhonePeGateway.method(null));
    }

    @Test
    void configured() {
        assertTrue(gw.configured());
        assertFalse(new PhonePeGateway("", "", "1", "sandbox", "", "", false, new ObjectMapper()).configured());
    }
}
