package com.vincent.oilmill.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Runs the real API (security, controllers, services, MongoDB) against a throwaway database,
 * with payments in local test mode so no gateway is called.
 */
@SpringBootTest(properties = {
        // A throwaway database on the local MongoDB, removed again when the tests finish.
        "spring.data.mongodb.uri=mongodb://localhost:27017/oilmill_test_${random.int[100000,999999]}",
        "app.payments.mock=true",
        "app.razorpay.webhook-secret=hook-secret",
        "app.phonepe.webhook-username=hook",
        "app.phonepe.webhook-password=pass",
        "app.admin.username=admin",
        "app.admin.password=Admin@test1",
        "app.superadmin.username=owner",
        "app.superadmin.password=Owner@test1",
})
@AutoConfigureMockMvc
@DirtiesContext
@org.springframework.context.annotation.Import(ApiFlowsTest.DropTestDatabase.class)
class ApiFlowsTest {

    /** Deletes the throwaway test database when the test context shuts down. */
    @org.springframework.boot.test.context.TestConfiguration
    static class DropTestDatabase {
        private final org.springframework.data.mongodb.core.MongoTemplate mongo;
        DropTestDatabase(org.springframework.data.mongodb.core.MongoTemplate mongo) { this.mongo = mongo; }
        @jakarta.annotation.PreDestroy
        void drop() { mongo.getDb().drop(); }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired org.springframework.data.mongodb.core.MongoTemplate mongo;
    @Autowired com.vincent.oilmill.repo.MissedQuestionRepository missedRepo;
    @Autowired com.vincent.oilmill.service.ShopOptionsService shopOptions;

    // ---------- helpers ----------

    private ResultActions call(MockHttpServletRequestBuilder req, String token, Object body) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return mvc.perform(req);
    }

    private JsonNode read(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8));
    }

    private String superToken() throws Exception {
        return read(call(post("/api/superadmin/login"), null, Map.of("username", "owner", "password", "Owner@test1"))
                .andExpect(status().isOk())).get("token").asText();
    }

    private String adminToken(String username, String password) throws Exception {
        return read(call(post("/api/admin/login"), null, Map.of("username", username, "password", password))
                .andExpect(status().isOk())).get("token").asText();
    }

    private String uniqueUser() {
        return "u" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    /** A fresh 10-digit Indian mobile number, so tests never collide. */
    private static long nextPhone = 9_700_000_000L;
    private synchronized String uniquePhone() {
        return String.valueOf(nextPhone++);
    }

    private JsonNode createAdmin(String superToken, String username) throws Exception {
        return read(call(post("/api/superadmin/admins"), superToken,
                Map.of("name", "Test Admin", "username", username, "password", "Start@1234"))
                .andExpect(status().isCreated()));
    }

    private long firstVariantId() throws Exception {
        return read(call(get("/api/products"), null, null).andExpect(status().isOk()))
                .get(0).get("variants").get(0).get("id").asLong();
    }

    private Map<String, Object> order(String phone, long variantId, int qty) {
        return Map.of("name", "Lakshmi Devi", "phone", phone, "address", "12, 3rd Cross, SS Puram",
                "city", "Tumakuru", "pincode", "572102", "fulfilment", "DELIVERY", "gateway", "PHONEPE",
                "items", java.util.List.of(Map.of("variantId", variantId, "qty", qty)));
    }

    // ---------- tests ----------

    @Nested
    @DisplayName("Hidden super admin")
    class SuperAdmin {

        @Test
        void logsInWithItsOwnRole() throws Exception {
            call(post("/api/superadmin/login"), null, Map.of("username", "owner", "password", "Owner@test1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.role").value("SUPER_ADMIN"));
        }

        @Test
        void wrongPasswordIsRejected() throws Exception {
            call(post("/api/superadmin/login"), null, Map.of("username", "owner", "password", "nope-nope"))
                    .andExpect(status().isUnauthorized());
        }

        @Test
        void cannotTurnOnReviewMessagesBeforeTheyAreSetUp() throws Exception {
            String t = superToken();
            call(get("/api/superadmin/options"), t, null).andExpect(jsonPath("$.whatsappReady").value(false))
                    .andExpect(jsonPath("$.smsReady").value(false)).andExpect(jsonPath("$.reviewPhotos").value(false));
            call(patch("/api/superadmin/options"), t, Map.of("reviewWhatsapp", true)).andExpect(status().isConflict());
            call(patch("/api/superadmin/options"), t, Map.of("reviewSms", true)).andExpect(status().isConflict());
        }

        @Test
        void hasEveryAdminFeature() throws Exception {
            String t = superToken();
            call(get("/api/admin/stats"), t, null).andExpect(status().isOk());
            call(get("/api/admin/orders"), t, null).andExpect(status().isOk());
            call(get("/api/admin/products"), t, null).andExpect(status().isOk());
            call(get("/api/admin/enquiries"), t, null).andExpect(status().isOk());
        }

        @Test
        void cannotUseTheNormalAdminLoginPage() throws Exception {
            call(post("/api/admin/login"), null, Map.of("username", "owner", "password", "Owner@test1"))
                    .andExpect(status().isUnauthorized());
        }

        @Test
        void teamListNeverLeaksPasswordHashes() throws Exception {
            String t = superToken();
            createAdmin(t, uniqueUser());
            String body = call(get("/api/superadmin/admins"), t, null).andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            assertThat(body).doesNotContain("$2a$").doesNotContainIgnoringCase("passwordHash");
        }
    }

    @Nested
    @DisplayName("Admin team management")
    class Team {

        @Test
        void newAdminCanLogInAndRunTheDashboard() throws Exception {
            String user = uniqueUser();
            createAdmin(superToken(), user);
            String t = adminToken(user, "Start@1234");
            call(get("/api/admin/orders"), t, null).andExpect(status().isOk());
        }

        @Test
        void adminCannotManageTheTeamOrUseTheSuperLogin() throws Exception {
            String user = uniqueUser();
            createAdmin(superToken(), user);
            String t = adminToken(user, "Start@1234");
            call(get("/api/superadmin/admins"), t, null).andExpect(status().isForbidden());
            call(post("/api/superadmin/admins"), t, Map.of("name", "X", "username", uniqueUser(), "password", "Start@1234"))
                    .andExpect(status().isForbidden());
            call(post("/api/superadmin/login"), null, Map.of("username", user, "password", "Start@1234"))
                    .andExpect(status().isUnauthorized());
        }

        @Test
        void duplicateOrReservedUsernamesAreRefused() throws Exception {
            String t = superToken();
            String user = uniqueUser();
            createAdmin(t, user);
            call(post("/api/superadmin/admins"), t, Map.of("name", "Dup", "username", user, "password", "Start@1234"))
                    .andExpect(status().is4xxClientError());
            call(post("/api/superadmin/admins"), t, Map.of("name", "Owner copy", "username", "owner", "password", "Start@1234"))
                    .andExpect(status().is4xxClientError());
        }

        @Test
        void weakInputIsRejected() throws Exception {
            String t = superToken();
            call(post("/api/superadmin/admins"), t, Map.of("name", "Short", "username", uniqueUser(), "password", "short"))
                    .andExpect(status().isBadRequest());
            call(post("/api/superadmin/admins"), t, Map.of("name", "Bad", "username", "a b", "password", "Start@1234"))
                    .andExpect(status().isBadRequest());
        }

        @Test
        void turningAnAdminOffEndsTheirSessionAtOnce() throws Exception {
            String st = superToken();
            String user = uniqueUser();
            long id = createAdmin(st, user).get("id").asLong();
            String t = adminToken(user, "Start@1234");

            call(patch("/api/superadmin/admins/" + id), st, Map.of("active", false)).andExpect(status().isOk());
            call(get("/api/admin/orders"), t, null).andExpect(status().isUnauthorized());
            // Right password, but the login is off: they are told to contact the owner.
            call(post("/api/admin/login"), null, Map.of("username", user, "password", "Start@1234"))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.message").value("This login has been turned off. Please contact the owner."));

            call(patch("/api/superadmin/admins/" + id), st, Map.of("active", true)).andExpect(status().isOk());
            adminToken(user, "Start@1234");
        }

        @Test
        void passwordResetLogsOutOldSessionsAndOldPassword() throws Exception {
            String st = superToken();
            String user = uniqueUser();
            long id = createAdmin(st, user).get("id").asLong();
            String old = adminToken(user, "Start@1234");

            call(put("/api/superadmin/admins/" + id + "/password"), st, Map.of("password", "Fresh@5678"))
                    .andExpect(status().is2xxSuccessful());
            call(get("/api/admin/orders"), old, null).andExpect(status().isUnauthorized());
            call(post("/api/admin/login"), null, Map.of("username", user, "password", "Start@1234"))
                    .andExpect(status().isUnauthorized());
            adminToken(user, "Fresh@5678");
        }

        @Test
        void removedAdminCanNoLongerLogIn() throws Exception {
            String st = superToken();
            String user = uniqueUser();
            long id = createAdmin(st, user).get("id").asLong();
            call(delete("/api/superadmin/admins/" + id), st, null).andExpect(status().is2xxSuccessful());
            call(post("/api/admin/login"), null, Map.of("username", user, "password", "Start@1234"))
                    .andExpect(status().isUnauthorized());
        }
    }

    private String customerToken(String phone) throws Exception {
        return read(call(post("/api/auth/register"), null, Map.of("name", "Asha", "phone", phone, "password", "Customer@1"))
                .andExpect(status().isCreated())).get("token").asText();
    }

    private Map<String, Object> address(String label, boolean isDefault) {
        return Map.of("label", label, "name", "Asha", "phone", "9845012345", "address", "12, SS Puram",
                "city", "Tumakuru", "pincode", "572102", "isDefault", isDefault);
    }

    @Nested
    @DisplayName("Saved addresses")
    class Addresses {
        private static final String URL = "/api/me/addresses";

        private long add(String t, String label, boolean isDefault) throws Exception {
            return read(call(post(URL), t, address(label, isDefault)).andExpect(status().isCreated())).get("id").asLong();
        }

        /** Labels in order, with * on the default one. */
        private String list(String t) throws Exception {
            StringBuilder b = new StringBuilder();
            for (JsonNode a : read(call(get(URL), t, null))) b.append(a.get("label").asText()).append(a.get("isDefault").asBoolean() ? "* " : " ");
            return b.toString().trim();
        }

        @Test
        void thereIsAlwaysExactlyOneDefault() throws Exception {
            String t = customerToken(uniquePhone());
            long home = add(t, "Home", false);
            assertThat(list(t)).isEqualTo("Home*");
            long shop = add(t, "Shop", true);
            assertThat(list(t)).isEqualTo("Shop* Home");
            call(put(URL + "/" + shop), t, address("Shop", false)).andExpect(status().isOk());
            assertThat(list(t)).isEqualTo("Shop* Home");
            call(put(URL + "/" + home), t, address("Home", true)).andExpect(status().isOk());
            assertThat(list(t)).isEqualTo("Home* Shop");
            call(delete(URL + "/" + home), t, null).andExpect(status().is2xxSuccessful());
            assertThat(list(t)).isEqualTo("Shop*");
        }

        @Test
        void nobodyCanTouchAnotherCustomersAddress() throws Exception {
            long id = add(customerToken(uniquePhone()), "Home", true);
            String other = customerToken(uniquePhone());
            call(put(URL + "/" + id), other, address("Mine", true)).andExpect(status().isNotFound());
            call(delete(URL + "/" + id), other, null).andExpect(status().isNotFound());
            call(get(URL), null, null).andExpect(status().isUnauthorized());
        }

        @Test
        void badPincodeIsRefused() throws Exception {
            Map<String, Object> a = new java.util.HashMap<>(address("Home", true));
            a.put("pincode", "12");
            call(post(URL), customerToken(uniquePhone()), a).andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("Profile")
    class ProfileTests {
        @Test
        void changePasswordNeedsTheCurrentOne() throws Exception {
            String phone = uniquePhone(), t = customerToken(phone);
            call(put("/api/me/password"), t, Map.of("currentPassword", "wrong-one", "newPassword", "Changed@2")).andExpect(status().isBadRequest());
            call(put("/api/me/password"), t, Map.of("currentPassword", "Customer@1", "newPassword", "Changed@2")).andExpect(status().is2xxSuccessful());
            call(post("/api/auth/login"), null, Map.of("phone", phone, "password", "Customer@1")).andExpect(status().isUnauthorized());
            call(post("/api/auth/login"), null, Map.of("phone", phone, "password", "Changed@2")).andExpect(status().isOk());
        }

        @Test
        void nameAndEmailCanBeChanged() throws Exception {
            String t = customerToken(uniquePhone());
            call(put("/api/me"), t, Map.of("name", "Asha R", "email", "not-an-email")).andExpect(status().isBadRequest());
            call(put("/api/me"), t, Map.of("name", " Asha R ", "email", "asha@example.com")).andExpect(status().isOk());
            call(get("/api/me"), t, null).andExpect(jsonPath("$.name").value("Asha R")).andExpect(jsonPath("$.email").value("asha@example.com"));
        }

        @Test
        void fiveWrongPasswordsLockTheCustomerLogin() throws Exception {
            String phone = uniquePhone();
            customerToken(phone);
            for (int i = 0; i < 5; i++) call(post("/api/auth/login"), null, Map.of("phone", phone, "password", "bad")).andExpect(status().isUnauthorized());
            call(post("/api/auth/login"), null, Map.of("phone", phone, "password", "Customer@1")).andExpect(status().isTooManyRequests());
        }

        @Test
        void twoSignUpsAtTheSameMomentMakeOneAccount() throws Exception {
            for (int round = 0; round < 3; round++) {
                String phone = uniquePhone();
                var go = new java.util.concurrent.CountDownLatch(1);
                var pool = java.util.concurrent.Executors.newFixedThreadPool(4);
                var results = new java.util.ArrayList<java.util.concurrent.Future<Integer>>();
                for (int i = 0; i < 4; i++) results.add(pool.submit(() -> {
                    go.await();
                    return call(post("/api/auth/register"), null, Map.of("name", "A", "phone", phone, "password", "Customer@1")).andReturn().getResponse().getStatus();
                }));
                go.countDown();
                var codes = new java.util.ArrayList<Integer>();
                for (var r : results) codes.add(r.get());
                pool.shutdown();
                assertThat(codes).containsExactlyInAnyOrder(201, 409, 409, 409);
            }
        }
    }

    @Nested
    @DisplayName("Shop assistant")
    class Assistant {
        private void ask(String text) throws Exception {
            call(post("/api/assistant/missed"), null, Map.of("text", text)).andExpect(status().isNoContent());
        }

        private java.util.Map<String, Integer> kept(String token) throws Exception {
            java.util.Map<String, Integer> m = new java.util.LinkedHashMap<>();
            read(call(get("/api/admin/assistant/missed"), token, null).andExpect(status().isOk())).forEach(q -> m.put(q.get("text").asText(), q.get("times").asInt()));
            return m;
        }

        @Test
        void questionsItCouldNotAnswerAreCountedWithoutNumbersOrEmails() throws Exception {
            String t = superToken();
            ask("Do you sell  Ghee?");
            ask("do you sell ghee?");
            ask("call me on 98450 12345 or a.b@example.com about ghee");
            ask("ನನ್ನ ನಂಬರ್ ೯೮೪೫೦೧೨೩೪೫ ತುಪ್ಪ ಇದೆಯಾ");
            assertThat(kept(t)).containsEntry("do you sell ghee?", 2)
                    .containsEntry("call me on ••• or ••• about ghee", 1)
                    .containsEntry("ನನ್ನ ನಂಬರ್ ••• ತುಪ್ಪ ಇದೆಯಾ", 1);
            call(delete("/api/admin/assistant/missed").param("text", "do you sell ghee?"), t, null).andExpect(status().isNoContent());
            assertThat(kept(t)).doesNotContainKey("do you sell ghee?");
            call(post("/api/assistant/missed"), null, Map.of("text", " ")).andExpect(status().isBadRequest());
            call(post("/api/assistant/missed"), null, Map.of("text", "x".repeat(501))).andExpect(status().isBadRequest());
        }

        @Test
        void onlyStaffCanReadThem() throws Exception {
            call(get("/api/admin/assistant/missed"), null, null).andExpect(status().isUnauthorized());
            call(delete("/api/admin/assistant/missed").param("text", "x"), null, null).andExpect(status().isUnauthorized());
        }

        @Test
        void theSuperAdminCanTurnItOff() throws Exception {
            String t = superToken();
            call(get("/api/settings"), null, null).andExpect(jsonPath("$.assistant").value(true));
            call(patch("/api/superadmin/options"), t, Map.of("assistant", false)).andExpect(jsonPath("$.assistant").value(false));
            try {
                call(get("/api/settings"), null, null).andExpect(jsonPath("$.assistant").value(false));
                ask("is anybody there");
                assertThat(kept(t)).doesNotContainKey("is anybody there");
            } finally {
                call(patch("/api/superadmin/options"), t, Map.of("assistant", true)).andExpect(jsonPath("$.assistant").value(true));
            }
        }

        @Test
        void theyAreDeletedAfter30Days() {
            var index = mongo.indexOps(com.vincent.oilmill.model.MissedQuestion.class).getIndexInfo().stream()
                    .filter(i -> i.getExpireAfter().isPresent()).findFirst().orElseThrow();
            assertThat(index.getExpireAfter()).contains(java.time.Duration.ofDays(30));
        }

        @Test
        void aFloodOfQuestionsIsNotStored() throws Exception {
            var one = new com.vincent.oilmill.service.MissedQuestions(missedRepo, mongo, shopOptions);
            for (int i = 0; i < 310; i++) one.add("flood again");
            assertThat(kept(superToken())).containsEntry("flood again", 300);
        }
    }

    @Nested
    @DisplayName("Payment webhooks")
    class Webhooks {
        private JsonNode place(String phone, String gateway) throws Exception {
            Map<String, Object> o = new java.util.HashMap<>(order(phone, firstVariantId(), 1));
            o.put("gateway", gateway);
            return read(call(post("/api/orders"), null, o).andExpect(status().isCreated())).get("order");
        }

        private String paid(JsonNode o) throws Exception {
            return read(call(get("/api/orders/" + o.get("orderNo").asText()).param("phone", o.get("phone").asText()), null, null)).get("paymentStatus").asText();
        }

        private int razorpay(String body, String secret) throws Exception {
            var mac = javax.crypto.Mac.getInstance("HmacSHA256");
            mac.init(new javax.crypto.spec.SecretKeySpec(secret.getBytes(), "HmacSHA256"));
            return mvc.perform(post("/api/payments/razorpay/webhook").contentType(MediaType.APPLICATION_JSON).content(body)
                    .header("X-Razorpay-Signature", java.util.HexFormat.of().formatHex(mac.doFinal(body.getBytes())))).andReturn().getResponse().getStatus();
        }

        @Test
        void onlyASignedRazorpayWebhookForTheFullAmountMarksTheOrderPaid() throws Exception {
            JsonNode o = place(uniquePhone(), "RAZORPAY");
            String body = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_9\",\"order_id\":\""
                    + o.get("razorpayOrderId").asText() + "\",\"amount\":AMOUNT,\"method\":\"upi\"}}}}";
            String full = body.replace("AMOUNT", String.valueOf(o.get("total").asInt() * 100));
            assertThat(razorpay(full, "wrong-secret")).isEqualTo(401);
            assertThat(razorpay(body.replace("AMOUNT", "100"), "hook-secret")).isEqualTo(200);
            assertThat(paid(o)).isEqualTo("PENDING");
            assertThat(razorpay(full, "hook-secret")).isEqualTo(200);
            assertThat(paid(o)).isEqualTo("PAID");
        }

        @Test
        void anUnsignedPhonePeWebhookIsRefused() throws Exception {
            call(post("/api/payments/phonepe/webhook"), null, Map.of("event", "checkout.order.completed")).andExpect(status().isUnauthorized());
        }

        @Test
        void aSignedPhonePeWebhookIsAcceptedButJunkInItChangesNothing() throws Exception {
            String hash = java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest("hook:pass".getBytes()));
            for (String body : new String[]{"{\"event\":\"checkout.order.completed\",\"payload\":{\"merchantOrderId\":\"SSO-000000-0000-1\"}}",
                    "{\"event\":\"checkout.order.completed\"}", "{\"event\":\"something.else\"}"}) {
                mvc.perform(post("/api/payments/phonepe/webhook").header("Authorization", hash).contentType(MediaType.APPLICATION_JSON).content(body))
                        .andExpect(status().isOk());
            }
            // Unreadable: an error makes PhonePe send it again.
            mvc.perform(post("/api/payments/phonepe/webhook").header("Authorization", hash).contentType(MediaType.APPLICATION_JSON).content("not json"))
                    .andExpect(status().isInternalServerError());
            assertThat(razorpay("not json", "hook-secret")).isEqualTo(500);
            assertThat(razorpay("{\"event\":\"refund.created\"}", "hook-secret")).isEqualTo(200);
        }

        @Test
        void thePaymentWindowsAnswerIsCheckedBeforeTheOrderIsPaid() throws Exception {
            JsonNode o = place(uniquePhone(), "RAZORPAY");
            String url = "/api/orders/" + o.get("orderNo").asText() + "/verify";
            call(post(url), null, Map.of("razorpayOrderId", "")).andExpect(status().isBadRequest());
            call(post(url), null, Map.of("razorpayOrderId", "order_of_someone_else", "razorpayPaymentId", "pay_1", "razorpaySignature", "x"))
                    .andExpect(status().isBadRequest());
            assertThat(paid(o)).isEqualTo("PENDING");
            call(post(url), null, Map.of("razorpayOrderId", o.get("razorpayOrderId").asText(), "razorpayPaymentId", "pay_1", "razorpaySignature", "mock"))
                    .andExpect(jsonPath("$.paymentStatus").value("PAID"));
        }

        @Test
        void severalUnpaidPhonePeOrdersCanExistAndBeRetried() throws Exception {
            for (int i = 0; i < 2; i++) {
                String phone = uniquePhone();
                String no = place(phone, "PHONEPE").get("orderNo").asText();
                call(post("/api/orders/" + no + "/pay"), null, Map.of("phone", phone, "gateway", "RAZORPAY")).andExpect(status().isOk());
                call(post("/api/orders/" + no + "/pay"), null, Map.of("phone", phone, "gateway", "CASH")).andExpect(status().isBadRequest());
            }
        }
    }

    @Nested
    @DisplayName("Mill dashboard")
    class Dashboard {
        @Test
        void enquiriesArriveAndCanBeMarkedHandled() throws Exception {
            String t = superToken();
            long id = read(call(post("/api/enquiries"), null, Map.of("name", "Hotel", "phone", "+91 9845012345", "message", "20 cans"))
                    .andExpect(status().isCreated())).get("id").asLong();
            call(post("/api/enquiries"), null, Map.of("name", "Hotel", "phone", "123", "message", "x")).andExpect(status().isBadRequest());
            JsonNode top = read(call(get("/api/admin/enquiries"), t, null)).get(0);
            assertThat(top.get("id").asLong()).isEqualTo(id);
            assertThat(top.get("phone").asText()).isEqualTo("9845012345");
            assertThat(top.get("kind").asText()).isEqualTo("General");
            call(patch("/api/admin/enquiries/" + id), t, Map.of("handled", true)).andExpect(jsonPath("$.handled").value(true));
            call(patch("/api/admin/enquiries/999999"), t, Map.of("handled", true)).andExpect(status().isNotFound());
        }

        @Test
        void statsCountOnlyPaidOrders() throws Exception {
            String t = superToken(), phone = uniquePhone();
            long before = read(call(get("/api/admin/stats"), t, null)).get("revenue").asLong();
            JsonNode o = read(call(post("/api/orders"), null, order(phone, firstVariantId(), 1))).get("order");
            assertThat(read(call(get("/api/admin/stats"), t, null)).get("revenue").asLong()).isEqualTo(before);
            call(patch("/api/admin/orders/" + o.get("orderNo").asText() + "/status"), t, Map.of("status", "PACKED")).andExpect(status().isConflict());
            call(patch("/api/admin/orders/" + o.get("orderNo").asText() + "/status"), t, Map.of("status", "LOST")).andExpect(status().isBadRequest());
            call(post("/api/orders/" + o.get("orderNo").asText() + "/phonepe/check"), null, Map.of("phone", phone));
            assertThat(read(call(get("/api/admin/stats"), t, null)).get("revenue").asLong()).isEqualTo(before + o.get("total").asLong());
        }

        @Test
        void aNewPriceIsChargedAtOnceAndAWrongOneChangesNothing() throws Exception {
            String t = superToken();
            JsonNode p = read(call(get("/api/admin/products"), t, null)).get(1), v = p.get("variants").get(0);
            String url = "/api/admin/products/" + p.get("id").asLong();
            long id = v.get("id").asLong();
            int price = v.get("price").asInt();
            for (int bad : new int[]{0, -5}) {
                call(put(url), t, Map.of("name", "Broken", "variants", java.util.List.of(Map.of("id", id, "price", bad)))).andExpect(status().isBadRequest());
            }
            call(put(url), t, Map.of("variants", java.util.List.of(Map.of("id", 999_999, "price", 10)))).andExpect(status().isBadRequest());
            assertThat(read(call(get("/api/admin/products"), t, null)).get(1)).isEqualTo(p);

            call(put(url), t, Map.of("variants", java.util.List.of(Map.of("id", id, "price", price + 7, "mrp", price + 100)))).andExpect(status().isOk());
            assertThat(read(call(post("/api/orders"), null, order(uniquePhone(), id, 1))).at("/order/subtotal").asInt()).isEqualTo(price + 7);
            call(put(url), t, Map.of("variants", java.util.List.of(Map.of("id", id, "inStock", false)))).andExpect(status().isOk());
            call(post("/api/orders"), null, order(uniquePhone(), id, 1)).andExpect(status().isConflict());
            call(put(url), t, Map.of("variants", java.util.List.of(Map.of("id", id, "inStock", true, "price", price, "mrp", v.get("mrp").asInt())))).andExpect(status().isOk());
        }

        @Test
        void trackingShowsWhenEachStepHappened() throws Exception {
            String t = superToken(), phone = uniquePhone();
            String no = read(call(post("/api/orders"), null, order(phone, firstVariantId(), 1))).get("order").get("orderNo").asText();
            var track = get("/api/orders/" + no).param("phone", phone);
            assertThat(read(call(track, null, null)).get("statusTimes")).isEmpty();
            call(post("/api/orders/" + no + "/phonepe/check"), null, Map.of("phone", phone));
            for (String s : java.util.List.of("CONFIRMED", "OUT_FOR_DELIVERY")) {
                call(patch("/api/admin/orders/" + no + "/status"), t, Map.of("status", s)).andExpect(status().isOk());
            }
            JsonNode times = read(call(track, null, null)).get("statusTimes");
            assertThat(times.fieldNames()).toIterable().containsExactlyInAnyOrder("PLACED", "CONFIRMED", "OUT_FOR_DELIVERY"); // Packed was skipped
            String confirmed = times.get("CONFIRMED").asText();

            // A wrong tap is put right: the later step disappears and the earlier time is kept.
            call(patch("/api/admin/orders/" + no + "/status"), t, Map.of("status", "CONFIRMED")).andExpect(status().isOk());
            times = read(call(track, null, null)).get("statusTimes");
            assertThat(times.fieldNames()).toIterable().containsExactlyInAnyOrder("PLACED", "CONFIRMED");
            assertThat(times.get("CONFIRMED").asText()).isEqualTo(confirmed);

            // Cancelling keeps the history.
            call(patch("/api/admin/orders/" + no + "/status"), t, Map.of("status", "CANCELLED")).andExpect(status().isOk());
            assertThat(read(call(track, null, null)).get("statusTimes").fieldNames()).toIterable().containsExactlyInAnyOrder("PLACED", "CONFIRMED", "CANCELLED");
        }

        @Test
        void aHiddenOilLeavesTheShopButStaysInTheDashboard() throws Exception {
            String t = superToken();
            JsonNode p = null;
            for (JsonNode x : read(call(get("/api/admin/products"), t, null))) if (x.get("slug").asText().equals("coconut-oil")) p = x;
            String url = "/api/admin/products/" + p.get("id").asLong();
            call(put(url), t, Map.of("active", false)).andExpect(status().isOk());
            try {
                call(get("/api/products/coconut-oil"), null, null).andExpect(status().isNotFound());
                assertThat(read(call(get("/api/products"), null, null))).hasSize(5);
                assertThat(read(call(get("/api/admin/products"), t, null))).hasSize(6);
            } finally {
                call(put(url), t, Map.of("active", true));
            }
            call(put(url), t, Map.of("variants", java.util.List.of(Map.of("id", p.get("variants").get(0).get("id").asLong(), "price", 0)))).andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("Broken requests")
    class Broken {
        @Test
        void getAClearAnswerInsteadOfACrash() throws Exception {
            Map<String, Object> o = new java.util.HashMap<>(order(uniquePhone(), 1, 1));
            o.put("items", java.util.Collections.singletonList(null));
            call(post("/api/orders"), null, o).andExpect(status().isBadRequest());
            o.put("items", java.util.List.of());
            call(post("/api/orders"), null, o).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Your cart is empty"));
            mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content("{oops")).andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("Product photos")
    class Photos {

        private JsonNode product(String token, String slug) throws Exception {
            for (JsonNode p : read(call(get("/api/admin/products"), token, null))) if (p.get("slug").asText().equals(slug)) return p;
            throw new AssertionError("no product " + slug);
        }

        @Test
        void mislabelledPhotosAreReplacedWithTheRightOilsCans() throws Exception {
            String t = superToken();
            for (String[] row : new String[][] { { "groundnut-oil", "groundnut" }, { "sunflower-oil", "sunflower" }, { "gingelly-sesame-oil", "sesame" }, { "safflower-oil", "safflower" } }) {
                JsonNode p = product(t, row[0]);
                assertThat(p.get("variants").get(0).get("imageUrl").asText()).as(row[0]).isEqualTo("/img/products/" + row[1] + "-5l-scene.webp");
                assertThat(p.get("variants").get(1).get("imageUrl").asText()).as(row[0]).isEqualTo("/img/products/" + row[1] + "-15l-scene.webp");
            }
        }

        @Test
        void aNewMainPhotoReachesTheSizesThatUsedTheOldOne() throws Exception {
            String t = superToken();
            JsonNode p = product(t, "mustard-oil");
            String own15 = p.get("variants").get(1).get("imageUrl").asText();

            JsonNode after = read(call(put("/api/admin/products/" + p.get("id").asLong()), t, Map.of("imageUrl", "https://img.example/new.jpg"))
                    .andExpect(status().isOk()));
            assertThat(after.get("imageUrl").asText()).isEqualTo("https://img.example/new.jpg");
            assertThat(after.get("variants").get(0).get("imageUrl").asText()).isEqualTo("https://img.example/new.jpg");
            assertThat(after.get("variants").get(1).get("imageUrl").asText()).isEqualTo(own15); // 15L had its own photo

            JsonNode cleared = read(call(put("/api/admin/products/" + p.get("id").asLong()), t, Map.of("imageUrl", " "))
                    .andExpect(status().isOk()));
            assertThat(cleared.get("imageUrl").isNull()).isTrue();
            assertThat(cleared.get("variants").get(0).get("imageUrl").isNull()).isTrue();
        }

        @Test
        void aPhotoAddedLaterShowsOnBothSizes() throws Exception {
            String t = superToken();
            JsonNode p = product(t, "sunflower-oil");
            long id = p.get("id").asLong();
            java.util.List<Map<String, Object>> none = new java.util.ArrayList<>(), seeded = new java.util.ArrayList<>();
            for (JsonNode v : p.get("variants")) {
                none.add(Map.of("id", v.get("id").asLong(), "imageUrl", ""));
                seeded.add(Map.of("id", v.get("id").asLong(), "imageUrl", v.get("imageUrl").asText()));
            }
            call(put("/api/admin/products/" + id), t, Map.of("imageUrl", "", "variants", none)).andExpect(status().isOk());
            JsonNode after = read(call(put("/api/admin/products/" + id), t, Map.of("imageUrl", "https://img.example/sunflower.jpg")));
            for (JsonNode v : after.get("variants")) assertThat(v.get("imageUrl").asText()).isEqualTo("https://img.example/sunflower.jpg");
            // Put the seeded photos back, so other tests see them whatever order they run in.
            call(put("/api/admin/products/" + id), t, Map.of("imageUrl", p.get("imageUrl").asText(), "variants", seeded)).andExpect(status().isOk());
        }
    }

    @Nested
    @DisplayName("Access control")
    class Access {

        @Test
        void staffApisNeedALogin() throws Exception {
            call(get("/api/admin/orders"), null, null).andExpect(status().isUnauthorized());
            call(get("/api/superadmin/admins"), null, null).andExpect(status().isUnauthorized());
        }

        @Test
        void aCustomerTokenOpensNoStaffApi() throws Exception {
            String phone = uniquePhone();
            String t = read(call(post("/api/auth/register"), null,
                    Map.of("name", "Ravi", "phone", phone, "password", "Customer@1"))
                    .andExpect(status().is2xxSuccessful())).get("token").asText();
            call(get("/api/admin/orders"), t, null).andExpect(status().isForbidden());
            call(get("/api/superadmin/admins"), t, null).andExpect(status().isForbidden());
        }

        @Test
        void aForgedTokenIsRejected() throws Exception {
            call(get("/api/admin/orders"), "eyJhbGciOiJIUzI1NiJ9.e30.forged", null).andExpect(status().isUnauthorized());
        }

        @Test
        void shopPagesAreOpenToEveryone() throws Exception {
            call(get("/api/products"), null, null).andExpect(status().isOk());
            call(get("/api/settings"), null, null).andExpect(status().isOk());
        }
    }

    @Nested
    @DisplayName("Customer accounts")
    class Customers {

        @Test
        void registerThenLogInWithAnyPhoneFormat() throws Exception {
            String phone = uniquePhone();
            call(post("/api/auth/register"), null, Map.of("name", "Asha", "phone", "+91 " + phone, "password", "Customer@1"))
                    .andExpect(status().is2xxSuccessful())
                    .andExpect(jsonPath("$.customer.phone").value(phone));
            call(post("/api/auth/login"), null, Map.of("phone", "0" + phone, "password", "Customer@1"))
                    .andExpect(status().isOk());
        }

        @Test
        void sameNumberCannotRegisterTwice() throws Exception {
            String phone = uniquePhone();
            Map<String, String> r = Map.of("name", "Asha", "phone", phone, "password", "Customer@1");
            call(post("/api/auth/register"), null, r).andExpect(status().is2xxSuccessful());
            call(post("/api/auth/register"), null, r).andExpect(status().is4xxClientError());
        }

        @Test
        void accountResponsesNeverIncludeThePasswordHash() throws Exception {
            String phone = uniquePhone();
            String body = call(post("/api/auth/register"), null, Map.of("name", "Asha", "phone", phone, "password", "Customer@1"))
                    .andReturn().getResponse().getContentAsString();
            assertThat(body).doesNotContain("$2a$").doesNotContain("Customer@1");
        }

        @Test
        void ordersPlacedWhileLoggedInShowUpInMyOrders() throws Exception {
            String phone = uniquePhone();
            String t = read(call(post("/api/auth/register"), null, Map.of("name", "Asha", "phone", phone, "password", "Customer@1")))
                    .get("token").asText();
            String orderNo = read(call(post("/api/orders"), t, order(phone, firstVariantId(), 1))
                    .andExpect(status().is2xxSuccessful())).get("order").get("orderNo").asText();
            call(get("/api/me/orders"), t, null)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].orderNo").value(orderNo));
        }
    }

    @Nested
    @DisplayName("Placing orders")
    class Orders {

        @Test
        void totalsAreWorkedOutOnTheServer() throws Exception {
            JsonNode product = read(call(get("/api/products"), null, null)).get(0);
            JsonNode v = product.get("variants").get(0);
            int price = v.get("price").asInt();

            JsonNode o = read(call(post("/api/orders"), null, order(uniquePhone(), v.get("id").asLong(), 1))
                    .andExpect(status().is2xxSuccessful())).get("order");
            int expectedFee = price >= 2500 ? 0 : 99;
            assertThat(o.get("subtotal").asInt()).isEqualTo(price);
            assertThat(o.get("deliveryFee").asInt()).isEqualTo(expectedFee);
            assertThat(o.get("total").asInt()).isEqualTo(price + expectedFee);
        }

        @Test
        void deliveryIsFreeAtTwoThousandFiveHundred() throws Exception {
            JsonNode v = read(call(get("/api/products"), null, null)).get(0).get("variants").get(0);
            int qty = (int) Math.ceil(2500.0 / v.get("price").asInt());
            JsonNode o = read(call(post("/api/orders"), null, order(uniquePhone(), v.get("id").asLong(), qty))
                    .andExpect(status().is2xxSuccessful())).get("order");
            assertThat(o.get("deliveryFee").asInt()).isZero();
        }

        @Test
        void badDetailsAreRejectedWithAClearMessage() throws Exception {
            long vid = firstVariantId();
            Map<String, Object> badPin = new java.util.HashMap<>(order(uniquePhone(), vid, 1));
            badPin.put("pincode", "5721");
            call(post("/api/orders"), null, badPin).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Pincode must be 6 digits"));

            call(post("/api/orders"), null, order("12345", vid, 1)).andExpect(status().isBadRequest());
            call(post("/api/orders"), null, order(uniquePhone(), vid, 51)).andExpect(status().isBadRequest());
            call(post("/api/orders"), null, order(uniquePhone(), 999_999, 1)).andExpect(status().is4xxClientError());
        }

        @Test
        void trackingNeedsTheMatchingMobileNumber() throws Exception {
            String phone = uniquePhone();
            String orderNo = read(call(post("/api/orders"), null, order(phone, firstVariantId(), 1)))
                    .get("order").get("orderNo").asText();
            call(get("/api/orders/" + orderNo).param("phone", phone), null, null).andExpect(status().isOk());
            call(get("/api/orders/" + orderNo).param("phone", "9000000001"), null, null).andExpect(status().isNotFound());
        }

        @Test
        void testModePaymentMarksTheOrderPaid() throws Exception {
            String phone = uniquePhone();
            String orderNo = read(call(post("/api/orders"), null, order(phone, firstVariantId(), 1)))
                    .get("order").get("orderNo").asText();
            call(post("/api/orders/" + orderNo + "/phonepe/check"), null, Map.of("phone", phone))
                    .andExpect(status().isOk());
            call(get("/api/orders/" + orderNo).param("phone", phone), null, null)
                    .andExpect(jsonPath("$.paymentStatus").value("PAID"));
        }
    }
}
