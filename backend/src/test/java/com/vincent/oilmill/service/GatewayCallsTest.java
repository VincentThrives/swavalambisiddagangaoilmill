package com.vincent.oilmill.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vincent.oilmill.web.ApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.Flow;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** What we really say to PhonePe and Razorpay, and what happens when they answer badly. Their servers are faked: no network, no money. */
class GatewayCallsTest {
    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient http = mock(HttpClient.class);
    private final List<HttpRequest> asked = new ArrayList<>();
    private final Deque<Object> answers = new ArrayDeque<>();

    private final PhonePeGateway phonepe = new PhonePeGateway("CLIENT", "SEC&RET", "1", "sandbox", "", "", false, json);
    private final RazorpayGateway razorpay = new RazorpayGateway("rzp_test_abc", "secret", "", false, json);

    @BeforeEach
    void fakeServers() throws Exception {
        ReflectionTestUtils.setField(phonepe, "http", http);
        ReflectionTestUtils.setField(razorpay, "http", http);
        when(http.send(any(), any())).thenAnswer(i -> {
            HttpRequest r = i.getArgument(0);
            asked.add(r);
            Object a = answers.remove();
            if (a instanceof IOException e) throw e;
            HttpResponse<?> res = mock(HttpResponse.class);
            Map.Entry<?, ?> e = (Map.Entry<?, ?>) a;
            when(res.statusCode()).thenReturn((Integer) e.getKey());
            doReturn(e.getValue()).when(res).body();
            when(res.request()).thenReturn(r);
            return res;
        });
    }

    private void answer(int status, String body) { answers.add(Map.entry(status, body)); }
    private void login(String token) { answer(200, "{\"access_token\":\"" + token + "\",\"expires_at\":" + (Instant.now().getEpochSecond() + 3600) + "}"); }
    private String auth(int i) { return asked.get(i).headers().firstValue("Authorization").orElse(null); }

    private static String body(HttpRequest r) {
        StringBuilder out = new StringBuilder();
        r.bodyPublisher().orElseThrow().subscribe(new Flow.Subscriber<>() {
            public void onSubscribe(Flow.Subscription s) { s.request(Long.MAX_VALUE); }
            public void onNext(ByteBuffer b) { out.append(StandardCharsets.UTF_8.decode(b)); }
            public void onError(Throwable t) { throw new IllegalStateException(t); }
            public void onComplete() {}
        });
        return out.toString();
    }

    private static void unavailable(org.assertj.core.api.ThrowableAssert.ThrowingCallable c, String message) {
        assertThatThrownBy(c).isInstanceOfSatisfying(ApiException.class, e -> {
            assertThat(e.status.value()).isEqualTo(502);
            assertThat(e.getMessage()).contains(message).doesNotContain("SEC", "secret");
        });
    }

    private String pay() { return phonepe.createPayment("SSO-1-1", 149900, "https://shop.test/back", "SSO-1"); }

    // ---- PhonePe ----

    @Test
    void phonePePaymentIsAskedForWithALoginAndTheExactAmount() throws Exception {
        login("T1");
        answer(200, "{\"redirectUrl\":\"https://phonepe.test/pay\"}");
        assertThat(pay()).isEqualTo("https://phonepe.test/pay");

        assertThat(asked.get(0).uri()).hasToString("https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token");
        assertThat(body(asked.get(0)).split("&")).containsExactlyInAnyOrder(
                "client_id=CLIENT", "client_secret=SEC%26RET", "client_version=1", "grant_type=client_credentials");
        assertThat(asked.get(1).uri()).hasToString("https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay");
        assertThat(auth(1)).isEqualTo("O-Bearer T1");
        JsonNode sent = json.readTree(body(asked.get(1)));
        assertThat(sent.get("merchantOrderId").asText()).isEqualTo("SSO-1-1");
        assertThat(sent.get("amount").asLong()).isEqualTo(149900);
        assertThat(sent.at("/paymentFlow/merchantUrls/redirectUrl").asText()).isEqualTo("https://shop.test/back");
    }

    @Test
    void theLoginIsReusedForTheNextCall() {
        login("T1");
        answer(200, "{\"redirectUrl\":\"https://phonepe.test/pay\"}");
        answer(200, "{\"state\":\"COMPLETED\",\"amount\":149900}");
        pay();
        assertThat(phonepe.orderStatus("SSO-1-1").get("state").asText()).isEqualTo("COMPLETED");
        assertThat(asked).hasSize(3);
        assertThat(asked.get(2).uri()).hasToString("https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/order/SSO-1-1/status?details=false");
    }

    @Test
    void aLoginPhonePeNoLongerAcceptsIsRenewedWithoutLosingTheCustomer() {
        login("OLD");
        answer(401, "{}");
        login("NEW");
        answer(200, "{\"redirectUrl\":\"https://phonepe.test/pay\"}");
        assertThat(pay()).isEqualTo("https://phonepe.test/pay");
        assertThat(asked.get(3).headers().allValues("Authorization")).containsExactly("O-Bearer NEW");
    }

    @Test
    void wrongPhonePeKeysDoNotLoopForever() {
        login("A");
        answer(401, "{}");
        login("B");
        answer(401, "{}");
        unavailable(this::pay, "PhonePe returned an error");
        assertThat(asked).hasSize(4);
    }

    @Test
    void anEmptyLoginIsNeverRemembered() {
        answer(200, "{}");
        unavailable(this::pay, "PhonePe");
        login("T2");
        answer(200, "{\"redirectUrl\":\"https://phonepe.test/pay\"}");
        assertThat(pay()).isEqualTo("https://phonepe.test/pay");
    }

    @Test
    void phonePeTroubleGivesAClearMessage() {
        answer(403, "{}");
        unavailable(this::pay, "PhonePe login failed");
        login("T1");
        answer(500, "oops");
        unavailable(this::pay, "PhonePe returned an error");
        answer(200, "{\"note\":\"no page to send the customer to\"}");
        unavailable(this::pay, "not responding");
        answers.add(new IOException("timeout"));
        unavailable(() -> phonepe.orderStatus("SSO-1-1"), "Could not reach PhonePe");
    }

    @Test
    void productionUsesTheRealPhonePeAddresses() {
        PhonePeGateway live = new PhonePeGateway("CLIENT", "S", "1", " Production ", "", "", false, json);
        ReflectionTestUtils.setField(live, "http", http);
        login("T1");
        answer(200, "{\"state\":\"PENDING\"}");
        live.orderStatus("SSO-1-1");
        assertThat(asked.get(0).uri()).hasToString("https://api.phonepe.com/apis/identity-manager/v1/oauth/token");
        assertThat(asked.get(1).uri().toString()).startsWith("https://api.phonepe.com/apis/pg/checkout/v2/order/");
    }

    // ---- Razorpay ----

    @Test
    void razorpayOrderIsCreatedWithTheExactAmount() throws Exception {
        answer(200, "{\"id\":\"order_9\"}");
        assertThat(razorpay.createOrder("SSO-1", 149900, Map.of("orderNo", "SSO-1"))).isEqualTo("order_9");
        assertThat(asked.get(0).uri()).hasToString("https://api.razorpay.com/v1/orders");
        assertThat(auth(0)).isEqualTo("Basic " + Base64.getEncoder().encodeToString("rzp_test_abc:secret".getBytes()));
        JsonNode sent = json.readTree(body(asked.get(0)));
        assertThat(sent.get("amount").asInt()).isEqualTo(149900);
        assertThat(sent.get("currency").asText()).isEqualTo("INR");
        assertThat(sent.get("receipt").asText()).isEqualTo("SSO-1");
    }

    @Test
    void razorpayPaymentIsLookedUpById() {
        answer(200, "{\"id\":\"pay_1\",\"status\":\"captured\"}");
        assertThat(razorpay.fetchPayment("pay_1").get("status").asText()).isEqualTo("captured");
        assertThat(asked.get(0).uri()).hasToString("https://api.razorpay.com/v1/payments/pay_1");
    }

    @Test
    void razorpayTroubleGivesAClearMessage() {
        answer(401, "{}");
        unavailable(() -> razorpay.createOrder("SSO-1", 100, Map.of()), "Payment service error");
        answer(200, "{}"); // no order id
        unavailable(() -> razorpay.createOrder("SSO-1", 100, Map.of()), "not responding");
        answers.add(new IOException("timeout"));
        unavailable(() -> razorpay.fetchPayment("pay_1"), "Could not confirm the payment");
    }
}
