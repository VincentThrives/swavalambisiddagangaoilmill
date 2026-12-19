package com.vincent.oilmill.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.vincent.oilmill.model.CustomerOrder;
import com.vincent.oilmill.model.CustomerOrder.Gateway;
import com.vincent.oilmill.model.CustomerOrder.PaymentStatus;
import com.vincent.oilmill.model.CustomerOrder.Status;
import com.vincent.oilmill.model.OrderItem;
import com.vincent.oilmill.model.Variant;
import com.vincent.oilmill.repo.OrderRepository;
import com.vincent.oilmill.repo.ProductRepository;
import com.vincent.oilmill.model.Product;
import com.vincent.oilmill.web.ApiException;
import com.vincent.oilmill.web.dto.CheckoutResponse;
import com.vincent.oilmill.web.dto.PlaceOrderRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final SecureRandom RNG = new SecureRandom();
    /** Razorpay states that mean the customer's money is secured. */
    private static final Set<String> OK_PAYMENT_STATES = Set.of("captured", "authorized");

    private final OrderRepository orders;
    private final ProductRepository products;
    private final RazorpayGateway razorpay;
    private final PhonePeGateway phonepe;
    private final String siteUrl;
    private final int freeDeliveryAbove;
    private final int deliveryFee;

    public OrderService(OrderRepository orders, ProductRepository products, RazorpayGateway razorpay,
                        PhonePeGateway phonepe,
                        @Value("${app.site-url}") String siteUrl,
                        @Value("${app.shop.free-delivery-above}") int freeDeliveryAbove,
                        @Value("${app.shop.delivery-fee}") int deliveryFee) {
        this.orders = orders;
        this.products = products;
        this.razorpay = razorpay;
        this.phonepe = phonepe;
        this.siteUrl = siteUrl.replaceAll("/+$", "");
        this.freeDeliveryAbove = freeDeliveryAbove;
        this.deliveryFee = deliveryFee;
    }

    /** Configured gateways, preferred first (PhonePe: one tap into the UPI app most customers already use). */
    public List<Gateway> gateways() {
        List<Gateway> g = new ArrayList<>();
        if (phonepe.configured()) g.add(Gateway.PHONEPE);
        if (razorpay.configured()) g.add(Gateway.RAZORPAY);
        return g;
    }

    private Gateway pickGateway(Gateway requested) {
        List<Gateway> available = gateways();
        if (available.isEmpty()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Online payment is being set up. Please order on WhatsApp or call us for now.");
        }
        if (requested == null) return available.get(0);
        if (!available.contains(requested)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "That payment option is not available right now. Please choose another.");
        }
        return requested;
    }

    public int deliveryFeeFor(int subtotal, CustomerOrder.Fulfilment f) {
        if (f == CustomerOrder.Fulfilment.PICKUP || subtotal >= freeDeliveryAbove) return 0;
        return deliveryFee;
    }

    public int freeDeliveryAbove() { return freeDeliveryAbove; }
    public int deliveryFee() { return deliveryFee; }

    /**
     * Saves the order as AWAITING_PAYMENT and opens a matching Razorpay order.
     * Prices always come from the database, never from the client.
     */
    public CheckoutResponse place(PlaceOrderRequest req, Long customerId) {
        Gateway gateway = pickGateway(req.gateway());
        CustomerOrder o = new CustomerOrder();
        o.customerName = req.name().trim();
        o.customerId = customerId;
        o.phone = normalisePhone(req.phone());
        o.email = req.email() == null || req.email().isBlank() ? null : req.email().trim();
        // Pickup at the mill is no longer offered: every order is home delivery (and pays delivery when due).
        o.fulfilment = CustomerOrder.Fulfilment.DELIVERY;
        o.notes = req.notes();
        if (o.fulfilment == CustomerOrder.Fulfilment.DELIVERY) {
            if (isBlank(req.address()) || isBlank(req.pincode())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Address and pincode are required for home delivery");
            }
            if (!req.pincode().trim().matches("\\d{6}")) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Pincode must be 6 digits");
            }
        }
        o.address = req.address();
        o.city = req.city();
        o.pincode = req.pincode() == null ? null : req.pincode().trim();

        int subtotal = 0, mrpTotal = 0;
        for (PlaceOrderRequest.Line line : req.items()) {
            // Sizes live inside their product: find the product that has this size, then the size itself.
            Product p = products.findByVariantsId(line.variantId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "A product in your cart is no longer available"));
            Variant v = p.variants.stream().filter(x -> line.variantId().equals(x.id)).findFirst()
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "A product in your cart is no longer available"));
            if (!v.inStock || !p.active) {
                throw new ApiException(HttpStatus.CONFLICT, p.name + " " + v.size + " is out of stock");
            }
            OrderItem it = new OrderItem();
            it.variantId = v.id;
            it.productName = p.name;
            it.size = v.size;
            it.imageUrl = v.imageUrl != null ? v.imageUrl : p.imageUrl;
            it.unitPrice = v.price;
            it.unitMrp = Math.max(v.mrp, v.price);
            it.qty = line.qty();
            it.lineTotal = v.price * line.qty();
            subtotal += it.lineTotal;
            mrpTotal += it.unitMrp * line.qty();
            o.items.add(it);
        }
        o.subtotal = subtotal;
        o.savings = mrpTotal - subtotal;
        o.deliveryFee = deliveryFeeFor(subtotal, o.fulfilment);
        o.total = subtotal + o.deliveryFee;
        o.orderNo = newOrderNo();
        orders.save(o);
        return startPayment(o, gateway);
    }

    /** Pay (again) for an unpaid order, with the same or a different gateway. */
    public CheckoutResponse retry(String orderNo, String phone, Gateway requested) {
        CustomerOrder o = findForCustomer(orderNo, phone);
        if (o.paymentStatus == PaymentStatus.PAID) {
            throw new ApiException(HttpStatus.CONFLICT, "This order is already paid");
        }
        if (o.status == Status.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "This order was cancelled. Please place a new order.");
        }
        Gateway gateway = pickGateway(requested == null ? o.gateway : requested);
        // The last PhonePe attempt may have gone through after all: check before taking money a second time.
        if (o.phonepeMerchantOrderId != null && !phonepe.mock()) {
            try {
                applyPhonePeStatus(o, o.phonepeMerchantOrderId);
            } catch (ApiException e) {
                log.warn("Could not re-check PhonePe attempt {} before a new payment", o.phonepeMerchantOrderId);
            }
            if (o.paymentStatus == PaymentStatus.PAID) {
                throw new ApiException(HttpStatus.CONFLICT, "This order is already paid");
            }
        }
        return startPayment(o, gateway);
    }

    private CheckoutResponse startPayment(CustomerOrder o, Gateway gateway) {
        o.gateway = gateway;
        String redirectUrl = null;
        Instant now = Instant.now();
        long stillUnpaid;
        if (gateway == Gateway.RAZORPAY) {
            // One Razorpay order can take several attempts, so it is created once and reused.
            if (o.razorpayOrderId == null) {
                o.razorpayOrderId = razorpay.createOrder(o.orderNo, o.total * 100,
                        Map.of("orderNo", o.orderNo, "phone", o.phone));
            }
            stillUnpaid = orders.startRazorpayAttempt(o.id, o.razorpayOrderId, now);
        } else {
            // PhonePe needs a new merchantOrderId for every attempt.
            o.phonepeAttempts++;
            o.phonepeMerchantOrderId = o.orderNo + "-" + o.phonepeAttempts;
            String returnUrl = siteUrl + "/payment/return?order=" + o.orderNo;
            redirectUrl = phonepe.createPayment(o.phonepeMerchantOrderId, o.total * 100L, returnUrl, o.orderNo);
            stillUnpaid = orders.startPhonePeAttempt(o.id, o.phonepeAttempts, o.phonepeMerchantOrderId, now);
        }
        // A webhook can confirm an earlier attempt while we wait for the gateway; never write over that.
        if (stillUnpaid == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "This order is already paid");
        }
        o.updatedAt = now;
        return checkout(o, redirectUrl);
    }

    public record PhonePeCheck(CustomerOrder order, String state) {}

    /**
     * Called when the customer comes back from PhonePe. Asks PhonePe directly (server to server)
     * whether the latest attempt completed; the browser's word is never taken for it.
     */
    public PhonePeCheck checkPhonePe(String orderNo, String phone) {
        CustomerOrder o = findForCustomer(orderNo, phone);
        if (o.paymentStatus == PaymentStatus.PAID) return new PhonePeCheck(o, "COMPLETED");
        if (o.phonepeMerchantOrderId == null) return new PhonePeCheck(o, "PENDING");
        if (phonepe.mock()) {
            markPaid(o, "PP_MOCK_" + o.phonepeMerchantOrderId, "test", Gateway.PHONEPE);
            return new PhonePeCheck(o, "COMPLETED");
        }
        String state = applyPhonePeStatus(o, o.phonepeMerchantOrderId);
        return new PhonePeCheck(o, state);
    }

    /** Webhook path. merchantOrderId is "ORDERNO-attempt"; we re-check that attempt with PhonePe. */
    public void confirmPhonePeFromWebhook(String merchantOrderId) {
        int dash = merchantOrderId == null ? -1 : merchantOrderId.lastIndexOf('-');
        if (dash <= 0) {
            log.warn("PhonePe webhook with unexpected merchantOrderId {}", merchantOrderId);
            return;
        }
        orders.findByOrderNo(merchantOrderId.substring(0, dash)).ifPresentOrElse(o -> {
            if (o.paymentStatus == PaymentStatus.PAID) return;
            String state = applyPhonePeStatus(o, merchantOrderId);
            log.info("PhonePe webhook for {}: {}", merchantOrderId, state);
        }, () -> log.warn("PhonePe webhook for unknown order {}", merchantOrderId));
    }

    /** Reads the attempt's status from PhonePe and marks the order paid if it completed for the full amount. */
    private String applyPhonePeStatus(CustomerOrder o, String merchantOrderId) {
        JsonNode s = phonepe.orderStatus(merchantOrderId);
        String state = s.path("state").asText("PENDING");
        if ("COMPLETED".equals(state)) {
            if (s.path("amount").asLong() != o.total * 100L) {
                log.error("PhonePe amount mismatch for {}: got {} paise, expected {}", merchantOrderId, s.path("amount"), o.total * 100L);
                return "FAILED";
            }
            JsonNode p = s.path("paymentDetails").path(0);
            markPaid(o, p.path("transactionId").asText(s.path("orderId").asText(merchantOrderId)),
                    PhonePeGateway.method(p.path("paymentMode").asText(null)), Gateway.PHONEPE);
        }
        return state;
    }

    /** Called by the browser after Razorpay Checkout succeeds. */
    public CustomerOrder confirm(String orderNo, String rzpOrderId, String paymentId, String signature) {
        CustomerOrder o = orders.findByOrderNo(orderNo)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        if (o.paymentStatus == PaymentStatus.PAID) return o;
        if (o.razorpayOrderId == null || !o.razorpayOrderId.equals(rzpOrderId) || isBlank(paymentId)
                || !razorpay.checkoutSignatureValid(rzpOrderId, paymentId, signature)) {
            log.warn("Rejected payment confirmation for {} (bad signature or order id)", orderNo);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment could not be verified. If money was debited, it will be confirmed automatically or refunded.");
        }
        String method = "test";
        if (!razorpay.mock()) {
            JsonNode p = razorpay.fetchPayment(paymentId);
            String status = p.path("status").asText();
            if (!rzpOrderId.equals(p.path("order_id").asText())
                    || p.path("amount").asLong() != o.total * 100L
                    || !OK_PAYMENT_STATES.contains(status)) {
                log.warn("Payment {} for {} failed checks: status={} amount={}", paymentId, orderNo, status, p.path("amount"));
                throw new ApiException(HttpStatus.BAD_REQUEST, "Payment was not completed. Please try again.");
            }
            method = p.path("method").asText(null);
        }
        markPaid(o, paymentId, method, Gateway.RAZORPAY);
        return o;
    }

    /** Backup path: Razorpay webhook (payment.captured / order.paid), works even if the customer closed the tab. */
    public void confirmFromWebhook(String rzpOrderId, String paymentId, String method, long amountPaise) {
        orders.findByRazorpayOrderId(rzpOrderId).ifPresentOrElse(o -> {
            if (o.paymentStatus == PaymentStatus.PAID) return;
            if (amountPaise != o.total * 100L) {
                log.error("Webhook amount mismatch for {}: got {} paise, expected {}", o.orderNo, amountPaise, o.total * 100L);
                return;
            }
            markPaid(o, paymentId, method, Gateway.RAZORPAY);
            log.info("Order {} marked paid via webhook", o.orderNo);
        }, () -> log.warn("Webhook for unknown Razorpay order {}", rzpOrderId));
    }

    private void markPaid(CustomerOrder o, String paymentId, String method, Gateway gateway) {
        if (o.paymentStatus == PaymentStatus.PAID) return; // webhook and return page can race
        o.paymentStatus = PaymentStatus.PAID;
        o.gateway = gateway;
        o.paymentRef = paymentId;
        if (gateway == Gateway.RAZORPAY) o.razorpayPaymentId = paymentId;
        if (o.status == Status.CANCELLED) {
            log.warn("Order {} was cancelled but has now been paid ({}): refund needed", o.orderNo, paymentId);
        }
        o.paymentMethod = method;
        o.paidAt = Instant.now();
        if (o.status == Status.AWAITING_PAYMENT) o.status = Status.PLACED;
        o.updatedAt = Instant.now();
        orders.save(o);
    }
    public CustomerOrder updateStatus(String orderNo, Status status) {
        CustomerOrder o = orders.findByOrderNo(orderNo)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        if (o.paymentStatus != PaymentStatus.PAID && status != Status.CANCELLED && status != Status.AWAITING_PAYMENT) {
            throw new ApiException(HttpStatus.CONFLICT, "This order is not paid yet. Only cancel it, or wait for payment.");
        }
        o.status = status;
        o.updatedAt = Instant.now();
        return orders.save(o);
    }

    public CustomerOrder findForCustomer(String orderNo, String phone) {
        String p = normalisePhone(phone);
        return orders.findByOrderNo(orderNo.trim().toUpperCase())
                .filter(o -> o.phone.equals(p))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                        "No order found for that order number and mobile number"));
    }

    private CheckoutResponse checkout(CustomerOrder o, String redirectUrl) {
        boolean mock = o.gateway == Gateway.RAZORPAY ? razorpay.mock() : phonepe.mock();
        return new CheckoutResponse(o, new CheckoutResponse.Payment(
                o.gateway.name(), mock,
                o.gateway == Gateway.RAZORPAY ? razorpay.keyId() : null,
                o.gateway == Gateway.RAZORPAY ? o.razorpayOrderId : null,
                redirectUrl, o.total * 100L, "INR", o.customerName, o.phone, o.email));
    }

    public static String normalisePhone(String raw) {
        String digits = raw == null ? "" : raw.replaceAll("\\D", "");
        if (digits.length() == 12 && digits.startsWith("91")) digits = digits.substring(2);
        if (digits.length() == 11 && digits.startsWith("0")) digits = digits.substring(1);
        if (!digits.matches("[6-9]\\d{9}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid 10-digit mobile number");
        }
        return digits;
    }

    private String newOrderNo() {
        String day = LocalDate.now(IST).format(DateTimeFormatter.ofPattern("yyMMdd"));
        String no;
        do {
            no = "SSO-" + day + "-" + (1000 + RNG.nextInt(9000));
        } while (orders.existsByOrderNo(no));
        return no;
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
