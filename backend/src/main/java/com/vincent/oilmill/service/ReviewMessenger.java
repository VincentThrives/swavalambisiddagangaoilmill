package com.vincent.oilmill.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Sends the "please rate your oil" message using templates approved in advance by WhatsApp and by DLT (India's SMS rules).
 * Both templates take two values: 1 = customer's first name, 2 = order number. The link is fixed text in the template,
 * because DLT allows only 30 letters per value.
 * WhatsApp: https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages
 * SMS (MSG91): https://docs.msg91.com/sms/send-sms
 */
@Component
public class ReviewMessenger {
    private final String waUrl, waToken, waPhoneId, waTemplate, waLanguage;
    private final String smsUrl, smsKey, smsTemplate;
    private final ObjectMapper json;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public ReviewMessenger(@Value("${app.whatsapp.url}") String waUrl,
                           @Value("${app.whatsapp.token}") String waToken,
                           @Value("${app.whatsapp.phone-id}") String waPhoneId,
                           @Value("${app.whatsapp.review-template}") String waTemplate,
                           @Value("${app.whatsapp.review-language}") String waLanguage,
                           @Value("${app.sms.url}") String smsUrl,
                           @Value("${app.sms.auth-key}") String smsKey,
                           @Value("${app.sms.review-template-id}") String smsTemplate,
                           ObjectMapper json) {
        this.waUrl = waUrl.trim();
        this.waToken = waToken.trim();
        this.waPhoneId = waPhoneId.trim();
        this.waTemplate = waTemplate.trim();
        this.waLanguage = waLanguage.trim();
        this.smsUrl = smsUrl.trim();
        this.smsKey = smsKey.trim();
        this.smsTemplate = smsTemplate.trim();
        this.json = json;
    }

    public boolean whatsappReady() { return !waToken.isEmpty() && !waPhoneId.isEmpty() && !waTemplate.isEmpty(); }
    public boolean smsReady() { return !smsKey.isEmpty() && !smsTemplate.isEmpty(); }

    /** @param phone 10-digit Indian mobile */
    public void whatsapp(String phone, String firstName, String orderNo) throws IOException, InterruptedException {
        JsonNode res = post(waUrl + "/" + waPhoneId + "/messages", "Authorization", "Bearer " + waToken, Map.of(
                "messaging_product", "whatsapp",
                "recipient_type", "individual",
                "to", "91" + phone,
                "type", "template",
                "template", Map.of(
                        "name", waTemplate,
                        "language", Map.of("code", waLanguage),
                        "components", List.of(Map.of("type", "body", "parameters", List.of(
                                Map.of("type", "text", "text", firstName),
                                Map.of("type", "text", "text", orderNo)))))));
        if (!res.path("messages").path(0).hasNonNull("id")) throw new IOException("WhatsApp did not accept the message");
    }

    /** @param phone 10-digit Indian mobile */
    public void sms(String phone, String firstName, String orderNo) throws IOException, InterruptedException {
        String name = firstName.length() > 30 ? firstName.substring(0, 30) : firstName;
        JsonNode res = post(smsUrl, "authkey", smsKey, Map.of(
                "template_id", smsTemplate,
                "short_url", "0",
                "recipients", List.of(Map.of("mobiles", "91" + phone, "VAR1", name, "VAR2", orderNo))));
        if (!"success".equals(res.path("type").asText())) throw new IOException("MSG91 refused: " + res.path("message").asText());
    }

    private JsonNode post(String url, String authHeader, String auth, Object body) throws IOException, InterruptedException {
        HttpResponse<String> res = http.send(HttpRequest.newBuilder(URI.create(url))
                .header("Content-Type", "application/json").header("Accept", "application/json").header(authHeader, auth)
                .timeout(Duration.ofSeconds(20))
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build(), HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() / 100 != 2) throw new IOException("HTTP " + res.statusCode() + " " + res.body());
        return json.readTree(res.body());
    }
}
