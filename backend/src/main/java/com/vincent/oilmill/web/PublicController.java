package com.vincent.oilmill.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vincent.oilmill.model.CustomerOrder;
import com.vincent.oilmill.model.Enquiry;
import com.vincent.oilmill.model.Product;
import com.vincent.oilmill.repo.EnquiryRepository;
import com.vincent.oilmill.repo.ProductRepository;
import com.vincent.oilmill.service.OrderService;
import com.vincent.oilmill.service.PhonePeGateway;
import com.vincent.oilmill.service.RazorpayGateway;
import com.vincent.oilmill.service.ShopOptionsService;
import com.vincent.oilmill.web.dto.CheckoutResponse;
import com.vincent.oilmill.web.dto.EnquiryRequest;
import com.vincent.oilmill.web.dto.PlaceOrderRequest;
import com.vincent.oilmill.web.dto.VerifyPaymentRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PublicController {
    private static final Logger log = LoggerFactory.getLogger(PublicController.class);
    private final ProductRepository products;
    private final EnquiryRepository enquiries;
    private final OrderService orderService;
    private final RazorpayGateway razorpay;
    private final PhonePeGateway phonepe;
    private final ShopOptionsService options;
    private final ObjectMapper json;
    private final String whatsapp;
    private final String phone;

    public PublicController(ProductRepository products, EnquiryRepository enquiries,
                            OrderService orderService, RazorpayGateway razorpay, PhonePeGateway phonepe,
                            ShopOptionsService options, ObjectMapper json,
                            @Value("${app.shop.whatsapp}") String whatsapp,
                            @Value("${app.shop.phone}") String phone) {
        this.products = products;
        this.enquiries = enquiries;
        this.orderService = orderService;
        this.razorpay = razorpay;
        this.phonepe = phonepe;
        this.options = options;
        this.json = json;
        this.whatsapp = whatsapp;
        this.phone = phone;
    }

    @GetMapping("/products")
    public List<Product> products() {
        return products.findByActiveTrueOrderBySortOrderAsc();
    }

    @GetMapping("/products/{slug}")
    public Product product(@PathVariable String slug) {
        return products.findBySlug(slug).filter(p -> p.active)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
    }

    /** Shop settings the storefront needs (delivery rule, contact numbers). */
    @GetMapping("/settings")
    public Map<String, Object> settings() {
        return Map.of(
                "freeDeliveryAbove", orderService.freeDeliveryAbove(),
                "deliveryFee", orderService.deliveryFee(),
                "onlinePayments", !orderService.gateways().isEmpty(),
                "gateways", orderService.gateways(),
                "reviewPhotos", options.get().reviewPhotos,
                "assistant", options.get().assistant,
                "whatsapp", whatsapp,
                "phone", phone);
    }

    /** Creates the order (awaiting payment) and returns the Razorpay Checkout details. */
    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutResponse place(@Valid @RequestBody PlaceOrderRequest req, Authentication auth) {
        // Logged-in customers get the order in "My orders"; guests can still check out.
        return orderService.place(req, AccountController.customerIdOrNull(auth));
    }

    /** Retry payment for an unpaid order (e.g. the customer closed the payment window). */
    @PostMapping("/orders/{orderNo}/pay")
    public CheckoutResponse retryPayment(@PathVariable String orderNo, @RequestBody Map<String, String> body) {
        CustomerOrder.Gateway g = null;
        String requested = body.get("gateway");
        if (requested != null && !requested.isBlank()) {
            try {
                g = CustomerOrder.Gateway.valueOf(requested);
            } catch (IllegalArgumentException e) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown payment option");
            }
        }
        return orderService.retry(orderNo, body.get("phone"), g);
    }

    /** Customer is back from PhonePe: we ask PhonePe for the real status. */
    @PostMapping("/orders/{orderNo}/phonepe/check")
    public OrderService.PhonePeCheck phonePeCheck(@PathVariable String orderNo, @RequestBody Map<String, String> body) {
        return orderService.checkPhonePe(orderNo, body.get("phone"));
    }

    /** PhonePe webhook. The body is only used to find the order; status is re-fetched from PhonePe. */
    @PostMapping("/payments/phonepe/webhook")
    public ResponseEntity<Void> phonePeWebhook(@RequestBody String raw,
                                               @RequestHeader(value = "Authorization", required = false) String auth) {
        if (!phonepe.webhookAuthValid(auth)) {
            log.warn("PhonePe webhook rejected: bad Authorization header");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            JsonNode root = json.readTree(raw);
            String event = root.path("event").asText();
            if (event.startsWith("checkout.order.")) {
                orderService.confirmPhonePeFromWebhook(root.path("payload").path("merchantOrderId").asText(null));
            }
        } catch (Exception e) {
            log.error("PhonePe webhook handling failed", e);
            return ResponseEntity.internalServerError().build();
        }
        return ResponseEntity.ok().build();
    }

    /** Browser hands back Razorpay's payment id + signature; we verify before marking paid. */
    @PostMapping("/orders/{orderNo}/verify")
    public CustomerOrder verify(@PathVariable String orderNo, @Valid @RequestBody VerifyPaymentRequest req) {
        return orderService.confirm(orderNo, req.razorpayOrderId(), req.razorpayPaymentId(), req.razorpaySignature());
    }

    /** Order tracking: the caller must know both the order number and the phone used. */
    @GetMapping("/orders/{orderNo}")
    public CustomerOrder track(@PathVariable String orderNo, @RequestParam String phone) {
        return orderService.findForCustomer(orderNo, phone);
    }

    /** Razorpay webhook: confirms payments even if the customer's browser never came back. */
    @PostMapping("/payments/razorpay/webhook")
    public ResponseEntity<Void> webhook(@RequestBody String raw,
                                        @RequestHeader(value = "X-Razorpay-Signature", required = false) String sig) {
        if (!razorpay.webhookSignatureValid(raw, sig)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            JsonNode root = json.readTree(raw);
            String event = root.path("event").asText();
            if (event.equals("payment.captured") || event.equals("order.paid")) {
                JsonNode p = root.path("payload").path("payment").path("entity");
                orderService.confirmFromWebhook(p.path("order_id").asText(), p.path("id").asText(),
                        p.path("method").asText(null), p.path("amount").asLong());
            }
        } catch (Exception e) {
            log.error("Webhook handling failed", e);
            return ResponseEntity.internalServerError().build(); // Razorpay retries
        }
        return ResponseEntity.ok().build();
    }

    @PostMapping("/enquiries")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> enquiry(@Valid @RequestBody EnquiryRequest req) {
        Enquiry e = new Enquiry();
        e.name = req.name().trim();
        e.phone = OrderService.normalisePhone(req.phone());
        e.kind = req.kind() == null ? "General" : req.kind();
        e.message = req.message().trim();
        enquiries.save(e);
        return Map.of("ok", true, "id", e.id);
    }
}
