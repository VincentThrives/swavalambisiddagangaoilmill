package com.vincent.oilmill.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vincent.oilmill.web.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

/**
 * Thin client for the Razorpay REST API (Orders + Payments) and signature checks.
 * Docs: https://razorpay.com/docs/payments/server-integration/java/
 *
 * Mock mode (app.payments.mock=true) is for local development only: no money moves
 * and every payment is accepted. It must never be enabled in production.
 */
@Service
public class RazorpayGateway {
    private static final Logger log = LoggerFactory.getLogger(RazorpayGateway.class);
    private static final String API = "https://api.razorpay.com/v1";

    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final boolean mock;
    private final ObjectMapper json;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public RazorpayGateway(@Value("${app.razorpay.key-id}") String keyId,
                           @Value("${app.razorpay.key-secret}") String keySecret,
                           @Value("${app.razorpay.webhook-secret}") String webhookSecret,
                           @Value("${app.payments.mock}") boolean mock,
                           ObjectMapper json) {
        this.keyId = keyId.trim();
        this.keySecret = keySecret.trim();
        this.webhookSecret = webhookSecret.trim();
        this.mock = mock;
        this.json = json;
        if (mock) {
            log.warn("*** PAYMENTS MOCK MODE IS ON: orders are marked paid without any real payment. Local testing only! ***");
        } else if (!configured()) {
            log.warn("Razorpay keys are not set (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET): checkout will be unavailable.");
        } else if (keyId.startsWith("rzp_test_")) {
            log.info("Razorpay is in TEST mode ({}). Switch to rzp_live_ keys to take real payments.", keyId);
        }
    }

    public boolean mock() { return mock; }
    public String keyId() { return mock ? "mock" : keyId; }
    public boolean configured() { return mock || (!keyId.isEmpty() && !keySecret.isEmpty()); }

    /** Creates a Razorpay order and returns its id (order_xxx). */
    public String createOrder(String receipt, int amountPaise, Map<String, String> notes) {
        if (mock) return "order_mock_" + receipt.replaceAll("[^A-Za-z0-9]", "");
        try {
            String body = json.writeValueAsString(Map.of(
                    "amount", amountPaise, "currency", "INR", "receipt", receipt, "notes", notes));
            JsonNode res = call(HttpRequest.newBuilder(URI.create(API + "/orders"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body)));
            return res.get("id").asText();
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.error("Razorpay order creation failed", e);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Payment service is not responding. Please try again.");
        }
    }

    /** GET /payments/{id}: used to confirm amount, order and status after checkout. */
    public JsonNode fetchPayment(String paymentId) {
        try {
            return call(HttpRequest.newBuilder(URI.create(API + "/payments/" + paymentId)).GET());
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.error("Razorpay payment fetch failed", e);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not confirm the payment. If money was debited, it will be confirmed automatically.");
        }
    }

    /** Checkout signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
    public boolean checkoutSignatureValid(String razorpayOrderId, String paymentId, String signature) {
        if (mock) return true;
        return safeEquals(hmac(razorpayOrderId + "|" + paymentId, keySecret), signature);
    }

    /** Webhook signature = HMAC_SHA256(raw body, webhook secret), sent in X-Razorpay-Signature. */
    public boolean webhookSignatureValid(String rawBody, String signature) {
        if (webhookSecret.isEmpty() || signature == null) return false;
        return safeEquals(hmac(rawBody, webhookSecret), signature);
    }

    private JsonNode call(HttpRequest.Builder req) throws Exception {
        String auth = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
        HttpResponse<String> res = http.send(req.header("Authorization", "Basic " + auth)
                .timeout(Duration.ofSeconds(20)).build(), HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() / 100 != 2) {
            log.error("Razorpay API {} -> {} {}", res.request().uri(), res.statusCode(), res.body());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Payment service error. Please try again.");
        }
        return json.readTree(res.body());
    }

    private static String hmac(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static boolean safeEquals(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
