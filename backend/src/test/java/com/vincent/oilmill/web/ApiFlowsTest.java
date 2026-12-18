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

    // ---------- helpers ----------

    private ResultActions call(MockHttpServletRequestBuilder req, String token, Object body) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return mvc.perform(req);
    }

    private JsonNode read(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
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
