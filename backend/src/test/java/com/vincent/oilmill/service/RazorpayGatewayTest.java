package com.vincent.oilmill.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** Expected signatures were computed independently with `openssl dgst -sha256 -hmac`. */
class RazorpayGatewayTest {
    private final RazorpayGateway live =
            new RazorpayGateway("rzp_test_abc", "test_key_secret", "whsec_test", false, new ObjectMapper());

    @Test
    void checkoutSignature() {
        String good = "6d0a2f9e0f77d4132453bd423131ef8fa6518e708022b1018c64d955f510a609";
        assertTrue(live.checkoutSignatureValid("order_IEIaMR65cu6nz3", "pay_IH4NVgf4Dreq1l", good));
        assertFalse(live.checkoutSignatureValid("order_IEIaMR65cu6nz3", "pay_OTHER", good));
        assertFalse(live.checkoutSignatureValid("order_IEIaMR65cu6nz3", "pay_IH4NVgf4Dreq1l", "mock"));
        assertFalse(live.checkoutSignatureValid("order_IEIaMR65cu6nz3", "pay_IH4NVgf4Dreq1l", null));
    }

    @Test
    void webhookSignature() {
        String body = "{\"event\":\"payment.captured\"}";
        assertTrue(live.webhookSignatureValid(body, "4f463a57dd128675850163391f0311888616d57bccca75c774c9cdb28134f851"));
        assertFalse(live.webhookSignatureValid(body + " ", "4f463a57dd128675850163391f0311888616d57bccca75c774c9cdb28134f851"));
        assertFalse(live.webhookSignatureValid(body, null));
    }

    @Test
    void notConfiguredWithoutKeys() {
        assertFalse(new RazorpayGateway("", "", "", false, new ObjectMapper()).configured());
        assertTrue(live.configured());
        assertFalse(live.mock());
    }
}
