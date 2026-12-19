package com.vincent.oilmill.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vincent.oilmill.web.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * PhonePe Payment Gateway, Standard Checkout v2 (OAuth + redirect).
 * Docs: https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-integration-website
 *
 * Flow: create payment -> redirect customer to PhonePe -> customer returns to our site ->
 * we call Order Status server-to-server. Payment is never trusted from the browser or webhook body.
 */
@Service
public class PhonePeGateway {
    private static final Logger log = LoggerFactory.getLogger(PhonePeGateway.class);

    private final String clientId;
    private final String clientSecret;
    private final String clientVersion;
    private final boolean production;
    private final String webhookUser;
    private final String webhookPass;
    private final boolean mock;
    private final ObjectMapper json;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    private String token;
    private long tokenExpiresAt; // epoch seconds

    public PhonePeGateway(@Value("${app.phonepe.client-id}") String clientId,
                          @Value("${app.phonepe.client-secret}") String clientSecret,
                          @Value("${app.phonepe.client-version}") String clientVersion,
                          @Value("${app.phonepe.env}") String env,
                          @Value("${app.phonepe.webhook-username}") String webhookUser,
                          @Value("${app.phonepe.webhook-password}") String webhookPass,
                          @Value("${app.payments.mock}") boolean mock,
                          ObjectMapper json) {
        this.clientId = clientId.trim();
        this.clientSecret = clientSecret.trim();
        this.clientVersion = clientVersion.trim();
        this.production = "production".equalsIgnoreCase(env.trim());
        this.webhookUser = webhookUser;
        this.webhookPass = webhookPass;
        this.mock = mock;
        this.json = json;
        if (!mock && configured()) {
            log.info("PhonePe PG enabled in {} mode", production ? "PRODUCTION" : "SANDBOX (no real money)");
        }
    }

    public boolean mock() { return mock; }
    public boolean configured() { return mock || (!clientId.isEmpty() && !clientSecret.isEmpty()); }

    private String tokenUrl() {
        return production ? "https://api.phonepe.com/apis/identity-manager/v1/oauth/token"
                : "https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token";
    }

    private String pgBase() {
        return production ? "https://api.phonepe.com/apis/pg" : "https://api-preprod.phonepe.com/apis/pg-sandbox";
    }

    /**
     * Starts a PhonePe checkout and returns the PhonePe page to send the customer to.
     * merchantOrderId must be unique per attempt (max 63 chars, letters, digits, _ and -).
     */
    public String createPayment(String merchantOrderId, long amountPaise, String returnUrl, String orderNo) {
        if (mock) return returnUrl;
        try {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("merchantOrderId", merchantOrderId);
            body.put("amount", amountPaise);
            body.put("expireAfter", 1200);
            body.put("metaInfo", Map.of("udf1", orderNo));
            body.put("paymentFlow", Map.of(
                    "type", "PG_CHECKOUT",
                    "message", "Swavalambi Siddaganga Oil Mill order " + orderNo,
                    "merchantUrls", Map.of("redirectUrl", returnUrl)));
            JsonNode res = call(HttpRequest.newBuilder(URI.create(pgBase() + "/checkout/v2/pay"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))));
            String url = res.path("redirectUrl").asText("");
            if (url.isEmpty()) throw new IllegalStateException("No redirectUrl in PhonePe response");
            return url;
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.error("PhonePe create payment failed for {}", merchantOrderId, e);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "PhonePe is not responding. Please try again or choose another payment option.");
        }
    }

    /** Order Status API: state PENDING / COMPLETED / FAILED, amount, paymentDetails[]. */
    public JsonNode orderStatus(String merchantOrderId) {
        try {
            return call(HttpRequest.newBuilder(URI.create(pgBase() + "/checkout/v2/order/"
                            + URLEncoder.encode(merchantOrderId, StandardCharsets.UTF_8) + "/status?details=false"))
                    .header("Content-Type", "application/json")
                    .GET());
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.error("PhonePe status check failed for {}", merchantOrderId, e);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not reach PhonePe to confirm the payment. Please check again in a minute.");
        }
    }

    /**
     * Webhook "SHA" auth: Authorization header = SHA256(username:password) set in the PhonePe dashboard.
     * This is a first filter only: the handler still re-checks the order via the Status API.
     */
    public boolean webhookAuthValid(String header) {
        if (header == null || webhookUser.isEmpty() || webhookPass.isEmpty()) return false;
        String got = header.trim().replaceFirst("(?i)^sha256[ =]+", "").toLowerCase();
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest((webhookUser + ":" + webhookPass).getBytes(StandardCharsets.UTF_8));
            String expected = HexFormat.of().formatHex(hash);
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), got.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }

    private synchronized String token() throws Exception {
        long now = Instant.now().getEpochSecond();
        if (token != null && now < tokenExpiresAt - 120) return token;
        Map<String, String> form = Map.of(
                "client_id", clientId,
                "client_version", clientVersion,
                "client_secret", clientSecret,
                "grant_type", "client_credentials");
        String body = form.entrySet().stream()
                .map(e -> URLEncoder.encode(e.getKey(), StandardCharsets.UTF_8) + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
        HttpResponse<String> res = http.send(HttpRequest.newBuilder(URI.create(tokenUrl()))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .timeout(Duration.ofSeconds(20))
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() / 100 != 2) {
            log.error("PhonePe token request failed: {} {}", res.statusCode(), res.body());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "PhonePe login failed. Please choose another payment option.");
        }
        JsonNode t = json.readTree(res.body());
        String fresh = t.path("access_token").asText("");
        if (fresh.isEmpty()) throw new IllegalStateException("No access_token in PhonePe response");
        token = fresh;
        long exp = t.path("expires_at").asLong(0);
        tokenExpiresAt = exp > 0 ? exp : now + 600;
        return token;
    }

    private JsonNode call(HttpRequest.Builder req) throws Exception {
        HttpResponse<String> res = send(req);
        if (res.statusCode() == 401) {
            // PhonePe ended our login early: log in again and repeat once, so the customer does not notice.
            synchronized (this) { token = null; }
            res = send(req);
            if (res.statusCode() == 401) synchronized (this) { token = null; }
        }
        if (res.statusCode() / 100 != 2) {
            log.error("PhonePe API {} -> {} {}", res.request().uri(), res.statusCode(), res.body());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "PhonePe returned an error. Please try again.");
        }
        return json.readTree(res.body());
    }

    private HttpResponse<String> send(HttpRequest.Builder req) throws Exception {
        return http.send(req.setHeader("Authorization", "O-Bearer " + token())
                .timeout(Duration.ofSeconds(20)).build(), HttpResponse.BodyHandlers.ofString());
    }

    /** PhonePe paymentMode -> our short method name. */
    public static String method(String paymentMode) {
        if (paymentMode == null) return null;
        return switch (paymentMode) {
            case "UPI_INTENT", "UPI_COLLECT", "UPI_QR" -> "upi";
            case "CARD" -> "card";
            case "NET_BANKING" -> "netbanking";
            default -> paymentMode.toLowerCase();
        };
    }
}
