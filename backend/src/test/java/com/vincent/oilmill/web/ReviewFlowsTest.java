package com.vincent.oilmill.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentLinkedQueue;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Reviews from delivery to the shop page, with a stand-in for WhatsApp and MSG91 so no real message is ever sent. */
@SpringBootTest(properties = {
        "spring.data.mongodb.uri=mongodb://localhost:27017/oilmill_test_${random.int[100000,999999]}",
        "app.payments.mock=true",
        "app.superadmin.username=owner", "app.superadmin.password=Owner@test1",
        "app.admin.username=admin", "app.admin.password=Admin@test1",
        "app.whatsapp.token=wa-token", "app.whatsapp.phone-id=555", "app.whatsapp.review-template=rate_your_oil",
        "app.sms.auth-key=sms-key", "app.sms.review-template-id=T1",
})
@AutoConfigureMockMvc
@DirtiesContext
@org.springframework.context.annotation.Import(ApiFlowsTest.DropTestDatabase.class)
class ReviewFlowsTest {
    record Sent(String path, String auth, JsonNode body) {}
    static final Queue<Sent> sent = new ConcurrentLinkedQueue<>();
    static volatile boolean providerDown;
    static HttpServer provider;

    @DynamicPropertySource
    static void provider(DynamicPropertyRegistry r) throws IOException {
        provider = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        provider.createContext("/", x -> {
            String path = x.getRequestURI().getPath();
            String auth = x.getRequestHeaders().getFirst(path.startsWith("/wa") ? "Authorization" : "authkey");
            sent.add(new Sent(path, auth, new ObjectMapper().readTree(x.getRequestBody())));
            byte[] out = (providerDown ? "{\"type\":\"error\",\"message\":\"no balance\"}"
                    : "{\"type\":\"success\",\"messages\":[{\"id\":\"wamid.1\"}]}").getBytes();
            x.sendResponseHeaders(200, out.length);
            x.getResponseBody().write(out);
            x.close();
        });
        provider.start();
        String base = "http://127.0.0.1:" + provider.getAddress().getPort();
        r.add("app.whatsapp.url", () -> base + "/wa");
        r.add("app.sms.url", () -> base + "/sms");
    }

    @AfterAll
    static void stop() { provider.stop(0); }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    private static long nextPhone = 9_600_000_000L;
    private String boss;

    @BeforeEach
    void start() throws Exception {
        boss = login("/api/superadmin/login", "owner", "Owner@test1");
        options(Map.of("reviewPhotos", false, "reviewWhatsapp", false, "reviewSms", false)).andExpect(status().isOk());
        providerDown = false;
        sent.clear();
    }

    // ---------- helpers ----------

    private ResultActions call(MockHttpServletRequestBuilder req, String token, Object body) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return mvc.perform(req);
    }

    private JsonNode read(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
    }

    private String login(String path, String user, String password) throws Exception {
        return read(call(post(path), null, Map.of("username", user, "password", password)).andExpect(status().isOk())).get("token").asText();
    }

    private ResultActions options(Map<String, Object> change) throws Exception {
        return call(patch("/api/superadmin/options"), boss, change);
    }

    private record Bought(String no, String phone, long productId, String slug) {}

    /** A paid order for one oil in both sizes. */
    private Bought buy(int productIndex) throws Exception {
        String phone = String.valueOf(nextPhone++);
        JsonNode p = read(call(get("/api/products"), null, null)).get(productIndex);
        List<Map<String, Object>> items = new ArrayList<>();
        p.get("variants").forEach(v -> items.add(Map.of("variantId", v.get("id").asLong(), "qty", 1)));
        String no = read(call(post("/api/orders"), null, Map.of("name", "Lakshmi Devi", "phone", phone, "address", "12, SS Puram",
                "city", "Tumakuru", "pincode", "572102", "fulfilment", "DELIVERY", "gateway", "PHONEPE", "items", items))
                .andExpect(status().isCreated())).get("order").get("orderNo").asText();
        call(post("/api/orders/" + no + "/phonepe/check"), null, Map.of("phone", phone)).andExpect(status().isOk());
        return new Bought(no, phone, p.get("id").asLong(), p.get("slug").asText());
    }

    private void setStatus(Bought b, String s) throws Exception {
        call(patch("/api/admin/orders/" + b.no + "/status"), boss, Map.of("status", s)).andExpect(status().isOk());
    }

    private Bought delivered(int productIndex) throws Exception {
        Bought b = buy(productIndex);
        setStatus(b, "DELIVERED");
        return b;
    }

    private ResultActions review(Bought b, int stars, String comment, String... photos) throws Exception {
        return call(post("/api/orders/" + b.no + "/reviews"), null,
                Map.of("phone", b.phone, "productId", b.productId, "rating", stars, "comment", comment, "photos", List.of(photos)));
    }

    private JsonNode latest() throws Exception { return read(call(get("/api/admin/reviews"), boss, null)).get(0); }

    private JsonNode shop(Bought b) throws Exception {
        return read(call(get("/api/products/" + b.slug + "/reviews"), null, null).andExpect(status().isOk()));
    }

    private ResultActions moderate(long id, Map<String, Object> m) throws Exception {
        return call(patch("/api/admin/reviews/" + id), boss, m);
    }

    private long waiting() throws Exception {
        return read(call(get("/api/admin/stats"), boss, null)).get("pendingReviews").asLong();
    }

    private static String image(String format, int side) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(side, side, BufferedImage.TYPE_INT_RGB), format, out);
        return "data:image/" + format + ";base64," + Base64.getEncoder().encodeToString(out.toByteArray());
    }

    // ---------- tests ----------

    @Test
    void aReviewWaitsForTheMillThenShowsWithoutPrivateDetails() throws Exception {
        Bought b = delivered(0);
        assertThat(read(call(get("/api/orders/" + b.no + "/reviews").param("phone", b.phone), null, null))).hasSize(1); // two sizes, one oil
        long before = waiting();
        review(b, 5, "  Smells like my grandmother's kitchen  ").andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING"));
        assertThat(waiting()).isEqualTo(before + 1);
        assertThat(shop(b).get("count").asInt()).isZero();

        long id = latest().get("id").asLong();
        moderate(id, Map.of("status", "APPROVED", "reply", "Thank you!")).andExpect(status().isOk());
        JsonNode page = shop(b);
        assertThat(page.get("average").asDouble()).isEqualTo(5);
        assertThat(page.get("stars").get(4).asInt()).isEqualTo(1);
        JsonNode r = page.get("reviews").get(0);
        assertThat(r.get("name").asText()).isEqualTo("Lakshmi");
        assertThat(r.get("comment").asText()).isEqualTo("Smells like my grandmother's kitchen");
        assertThat(r.get("reply").asText()).isEqualTo("Thank you!");
        assertThat(page.toString()).doesNotContain(b.phone, b.no, "Devi");
        JsonNode ratings = read(call(get("/api/reviews/ratings"), null, null));
        assertThat(ratings).hasSize(1);
        assertThat(ratings.get(0).get("productId").asLong()).isEqualTo(b.productId);

        moderate(id, Map.of("status", "HIDDEN")).andExpect(jsonPath("$.reply").value("Thank you!"));
        assertThat(shop(b).get("count").asInt()).isZero();
        moderate(999_999, Map.of("status", "HIDDEN")).andExpect(status().isNotFound());
    }

    @Test
    void onlyTheBuyerCanReviewAndOnlyOnceAfterDelivery() throws Exception {
        Bought b = buy(1);
        review(b, 5, "early").andExpect(status().isConflict());
        call(get("/api/orders/" + b.no + "/reviews").param("phone", b.phone), null, null).andExpect(content().json("[]"));
        setStatus(b, "DELIVERED");
        review(new Bought(b.no, "9000000001", b.productId, b.slug), 5, "stranger").andExpect(status().isNotFound());
        review(new Bought(b.no, b.phone, 999_999, b.slug), 5, "other oil").andExpect(status().isBadRequest());
        review(b, 0, "no stars").andExpect(status().isBadRequest());
        review(b, 6, "too many").andExpect(status().isBadRequest());
        review(b, 4, "x".repeat(1001)).andExpect(status().isBadRequest());
        review(b, 4, "good").andExpect(status().isCreated());
        review(b, 1, "again").andExpect(status().isConflict());
    }

    @Test
    void tappingSendManyTimesAtOnceLeavesOneReview() throws Exception {
        Bought b = delivered(5);
        int before = read(call(get("/api/admin/reviews"), boss, null)).size();
        try (var pool = java.util.concurrent.Executors.newFixedThreadPool(6)) {
            var go = new java.util.concurrent.CountDownLatch(1);
            List<java.util.concurrent.Future<Integer>> taps = new ArrayList<>();
            for (int i = 0; i < 6; i++) taps.add(pool.submit(() -> { go.await(); return review(b, 5, "good").andReturn().getResponse().getStatus(); }));
            go.countDown();
            List<Integer> got = new ArrayList<>();
            for (var tap : taps) got.add(tap.get());
            assertThat(got).containsOnlyOnce(201).containsOnly(201, 409);
        }
        assertThat(read(call(get("/api/admin/reviews"), boss, null))).hasSize(before + 1);
    }

    @Test
    void photosFollowTheSuperAdminsSwitch() throws Exception {
        Bought b = delivered(2);
        String ok = image("jpg", 40);
        review(b, 5, "switch is off", ok).andExpect(status().isConflict());
        options(Map.of("reviewPhotos", true)).andExpect(jsonPath("$.reviewPhotos").value(true));
        call(get("/api/settings"), null, null).andExpect(jsonPath("$.reviewPhotos").value(true));

        String notAPhoto = Base64.getEncoder().encodeToString("<script>".getBytes());
        review(b, 5, "not a photo", "data:image/jpeg;base64," + notAPhoto).andExpect(status().isBadRequest());
        review(b, 5, "png", image("png", 40)).andExpect(status().isBadRequest());
        review(b, 5, "huge", image("jpg", 1601)).andExpect(status().isBadRequest());
        review(b, 5, "broken", "%%%").andExpect(status().isBadRequest());
        review(b, 5, "four", ok, ok, ok, ok).andExpect(status().isBadRequest());
        review(b, 5, "two photos", ok, ok).andExpect(status().isCreated());

        JsonNode r = latest();
        long id = r.get("id").asLong();
        String photo = r.get("photos").get(0).asText(), second = r.get("photos").get(1).asText();
        call(get("/api/reviews/photos/" + photo), null, null).andExpect(status().isNotFound()); // not approved yet
        call(get("/api/admin/reviews/photos/" + photo), null, null).andExpect(status().isUnauthorized());
        call(get("/api/admin/reviews/photos/" + photo), boss, null).andExpect(status().isOk()).andExpect(content().contentType(MediaType.IMAGE_JPEG));
        call(delete("/api/admin/reviews/" + id + "/photos/" + second), boss, null).andExpect(jsonPath("$.photos.length()").value(1));

        moderate(id, Map.of("status", "APPROVED"));
        call(get("/api/reviews/photos/" + photo), null, null).andExpect(status().isOk()).andExpect(header().string("Cache-Control", "max-age=3600, public"));
        assertThat(shop(b).get("reviews").get(0).get("photos")).hasSize(1);

        options(Map.of("reviewPhotos", false));
        assertThat(shop(b).get("reviews").get(0).get("photos")).isEmpty();
        call(get("/api/reviews/photos/" + photo), null, null).andExpect(status().isNotFound());
        options(Map.of("reviewPhotos", true)); // nothing was lost
        call(get("/api/reviews/photos/" + photo), null, null).andExpect(status().isOk());
        moderate(id, Map.of("status", "HIDDEN"));
    }

    @Test
    void theSwitchesBelongToTheSuperAdmin() throws Exception {
        String admin = login("/api/admin/login", "admin", "Admin@test1");
        call(get("/api/admin/reviews"), admin, null).andExpect(status().isOk());
        call(get("/api/admin/reviews"), null, null).andExpect(status().isUnauthorized());
        call(get("/api/superadmin/options"), admin, null).andExpect(status().isForbidden());
        call(patch("/api/superadmin/options"), admin, Map.of("reviewSms", true)).andExpect(status().isForbidden());
    }

    @Test
    void asksOnceOnEachChannelThatIsOn() throws Exception {
        delivered(3); // both switches are off
        options(Map.of("reviewWhatsapp", true, "reviewSms", true)).andExpect(jsonPath("$.smsReady").value(true));
        Bought b = buy(3);
        assertThat(sent).isEmpty();
        setStatus(b, "DELIVERED");
        await().atMost(Duration.ofSeconds(10)).until(() -> sent.size() == 2);
        setStatus(b, "PACKED");
        setStatus(b, "DELIVERED");
        await().during(Duration.ofMillis(400)).atMost(Duration.ofSeconds(5)).until(() -> sent.size() == 2);

        Sent wa = sent.stream().filter(x -> x.path.equals("/wa/555/messages")).findFirst().orElseThrow();
        assertThat(wa.auth).isEqualTo("Bearer wa-token");
        assertThat(wa.body.get("to").asText()).isEqualTo("91" + b.phone);
        assertThat(wa.body.at("/template/name").asText()).isEqualTo("rate_your_oil");
        assertThat(wa.body.at("/template/components/0/parameters/0/text").asText()).isEqualTo("Lakshmi");
        assertThat(wa.body.at("/template/components/0/parameters/1/text").asText()).isEqualTo(b.no);
        Sent sms = sent.stream().filter(x -> x.path.equals("/sms")).findFirst().orElseThrow();
        assertThat(sms.auth).isEqualTo("sms-key");
        assertThat(sms.body.at("/recipients/0").toString()).contains("91" + b.phone, "Lakshmi", b.no);
    }

    @Test
    void aFailedMessageIsNotMarkedAsSentSoItCanBeTriedAgain() throws Exception {
        options(Map.of("reviewSms", true));
        providerDown = true;
        Bought b = delivered(4);
        await().atMost(Duration.ofSeconds(10)).until(() -> sent.size() == 1 && asked(b).isNull());
        providerDown = false;
        setStatus(b, "DELIVERED");
        await().atMost(Duration.ofSeconds(10)).until(() -> sent.size() == 2 && !asked(b).isNull());
    }

    private JsonNode asked(Bought b) throws Exception {
        return read(call(get("/api/orders/" + b.no).param("phone", b.phone), null, null)).get("reviewAskedSms");
    }
}
