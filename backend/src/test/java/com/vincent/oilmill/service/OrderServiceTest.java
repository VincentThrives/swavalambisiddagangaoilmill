package com.vincent.oilmill.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vincent.oilmill.model.CustomerOrder;
import com.vincent.oilmill.model.CustomerOrder.Gateway;
import com.vincent.oilmill.model.CustomerOrder.PaymentStatus;
import com.vincent.oilmill.model.CustomerOrder.Status;
import com.vincent.oilmill.model.Product;
import com.vincent.oilmill.repo.OrderRepository;
import com.vincent.oilmill.repo.ProductRepository;
import com.vincent.oilmill.web.ApiException;
import com.vincent.oilmill.web.dto.CheckoutResponse;
import com.vincent.oilmill.web.dto.PlaceOrderRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/** The money rules of an order, with the gateways and database faked: nothing here may mark an unpaid order paid. */
class OrderServiceTest {
    private static final String PHONE = "9845012345";

    private final OrderRepository orders = mock(OrderRepository.class);
    private final ProductRepository products = mock(ProductRepository.class);
    private final RazorpayGateway razorpay = mock(RazorpayGateway.class);
    private final PhonePeGateway phonepe = mock(PhonePeGateway.class);
    private final OrderService service = new OrderService(orders, products, razorpay, phonepe, "https://shop.test", 2500, 99);
    private final ObjectMapper json = new ObjectMapper();
    private Product oil;

    @BeforeEach
    void shop() {
        oil = new Product();
        oil.name = "Groundnut Oil";
        oil.imageUrl = "/main.webp";
        oil.addVariant("5L", 5, 1400, 2000, null).id = 1L;
        oil.addVariant("15L", 15, 4200, 4000, "/15.webp").id = 2L;
        when(products.findByVariantsId(1L)).thenReturn(Optional.of(oil));
        when(products.findByVariantsId(2L)).thenReturn(Optional.of(oil));
        when(phonepe.configured()).thenReturn(true);
        when(razorpay.configured()).thenReturn(true);
        when(phonepe.createPayment(any(), anyLong(), any(), any())).thenReturn("https://phonepe.test/pay");
        when(razorpay.createOrder(any(), anyInt(), any())).thenReturn("order_1");
        when(orders.save(any())).thenAnswer(i -> i.getArgument(0));
        when(orders.startPhonePeAttempt(any(), anyInt(), any(), any())).thenReturn(1L);
        when(orders.startRazorpayAttempt(any(), any(), any())).thenReturn(1L);
    }

    private PlaceOrderRequest request(Gateway g, PlaceOrderRequest.Line... lines) {
        return new PlaceOrderRequest("Asha", "+91 98450 12345", " ", "12, SS Puram", "Tumakuru", " 572102 ", null, g, null, List.of(lines));
    }

    private static PlaceOrderRequest.Line line(long id, int qty) { return new PlaceOrderRequest.Line(id, qty); }

    /** An unpaid ₹1,499 order already in the database. */
    private CustomerOrder unpaid() {
        CustomerOrder o = new CustomerOrder();
        o.id = 7L;
        o.orderNo = "SSO-1";
        o.phone = PHONE;
        o.total = 1499;
        o.gateway = Gateway.RAZORPAY;
        o.razorpayOrderId = "order_1";
        when(orders.findByOrderNo("SSO-1")).thenReturn(Optional.of(o));
        when(orders.findByRazorpayOrderId("order_1")).thenReturn(Optional.of(o));
        return o;
    }

    private JsonNode node(String s) {
        try { return json.readTree(s); } catch (Exception e) { throw new IllegalStateException(e); }
    }

    private static void refused(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, int status, String message) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class, e -> {
            assertThat(e.status.value()).isEqualTo(status);
            assertThat(e.getMessage()).contains(message);
        });
    }

    // ---- placing ----

    @Test
    void addsUpLinesSavingsAndDelivery() {
        CustomerOrder o = service.place(request(null, line(1, 1)), 5L).order();
        assertThat(o.subtotal).isEqualTo(1400);
        assertThat(o.savings).isEqualTo(600);
        assertThat(o.deliveryFee).isEqualTo(99);
        assertThat(o.total).isEqualTo(1499);
        assertThat(o.customerId).isEqualTo(5L);
        assertThat(o.phone).isEqualTo(PHONE);
        assertThat(o.pincode).isEqualTo("572102");
        assertThat(o.email).isNull();
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PENDING);
        assertThat(o.status).isEqualTo(Status.AWAITING_PAYMENT);
    }

    @Test
    void anMrpBelowThePriceNeverGivesNegativeSavings() {
        CustomerOrder o = service.place(request(null, line(2, 1)), null).order();
        assertThat(o.savings).isZero();
        assertThat(o.deliveryFee).isZero();
        assertThat(o.items.get(0).imageUrl).isEqualTo("/15.webp");
    }

    @Test
    void deliveryIsChargedJustBelowTheFreeLimitOnly() {
        assertThat(service.deliveryFeeFor(2499, CustomerOrder.Fulfilment.DELIVERY)).isEqualTo(99);
        assertThat(service.deliveryFeeFor(2500, CustomerOrder.Fulfilment.DELIVERY)).isZero();
    }

    @Test
    void soldOutAndHiddenOilsCannotBeOrdered() {
        oil.variants.get(0).inStock = false;
        refused(() -> service.place(request(null, line(1, 1)), null), 409, "out of stock");
        oil.variants.get(0).inStock = true;
        oil.active = false;
        refused(() -> service.place(request(null, line(1, 1)), null), 409, "out of stock");
        verify(orders, never()).save(any());
    }

    @Test
    void withoutGatewayKeysNoOrderIsSaved() {
        when(phonepe.configured()).thenReturn(false);
        when(razorpay.configured()).thenReturn(false);
        refused(() -> service.place(request(null, line(1, 1)), null), 503, "WhatsApp");
        verify(orders, never()).save(any());
    }

    @Test
    void aGatewayWithoutKeysCannotBeChosen() {
        when(razorpay.configured()).thenReturn(false);
        refused(() -> service.place(request(Gateway.RAZORPAY, line(1, 1)), null), 400, "not available");
    }

    @Test
    void phonePeIsAskedForTheExactTotalInPaise() {
        CheckoutResponse r = service.place(request(Gateway.PHONEPE, line(1, 1)), null);
        String no = r.order().orderNo;
        verify(phonepe).createPayment(no + "-1", 149900L, "https://shop.test/payment/return?order=" + no, no);
        assertThat(r.payment().redirectUrl()).isEqualTo("https://phonepe.test/pay");
    }

    // ---- Razorpay confirmation ----

    private CustomerOrder confirmWith(String payment) {
        when(razorpay.checkoutSignatureValid("order_1", "pay_1", "sig")).thenReturn(true);
        when(razorpay.fetchPayment("pay_1")).thenReturn(node(payment));
        return service.confirm("SSO-1", "order_1", "pay_1", "sig");
    }

    @Test
    void aGenuinePaymentPlacesTheOrder() {
        unpaid();
        CustomerOrder o = confirmWith("{\"order_id\":\"order_1\",\"amount\":149900,\"status\":\"captured\",\"method\":\"upi\"}");
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PAID);
        assertThat(o.status).isEqualTo(Status.PLACED);
        assertThat(o.paymentRef).isEqualTo("pay_1");
        assertThat(o.paymentMethod).isEqualTo("upi");
        assertThat(o.paidAt).isNotNull();
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"order_id\":\"order_1\",\"amount\":100,\"status\":\"captured\"}",       // ₹1 instead of ₹1,499
            "{\"order_id\":\"order_2\",\"amount\":149900,\"status\":\"captured\"}",    // payment for another order
            "{\"order_id\":\"order_1\",\"amount\":149900,\"status\":\"failed\"}" })
    void aWrongAmountOrderOrStatusIsNotPaid(String payment) {
        CustomerOrder o = unpaid();
        refused(() -> confirmWith(payment), 400, "not completed");
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PENDING);
    }

    @Test
    void aForgedSignatureIsNotPaid() {
        CustomerOrder o = unpaid();
        refused(() -> service.confirm("SSO-1", "order_1", "pay_1", "forged"), 400, "could not be verified");
        refused(() -> service.confirm("SSO-1", "order_other", "pay_1", "sig"), 400, "could not be verified");
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PENDING);
        verify(orders, never()).save(any());
    }

    @Test
    void theWebhookChecksTheAmountAndCountsOnlyOnce() {
        CustomerOrder o = unpaid();
        service.confirmFromWebhook("order_1", "pay_1", "card", 100);
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PENDING);
        service.confirmFromWebhook("order_1", "pay_1", "card", 149900);
        service.confirmFromWebhook("order_1", "pay_2", "upi", 149900);
        assertThat(o.paymentRef).isEqualTo("pay_1");
        verify(orders, times(1)).save(o);
        assertThatCode(() -> service.confirmFromWebhook("order_unknown", "p", "upi", 1)).doesNotThrowAnyException();
    }

    // ---- PhonePe confirmation ----

    private CustomerOrder phonePeOrder(String statusJson) {
        CustomerOrder o = unpaid();
        o.gateway = Gateway.PHONEPE;
        o.phonepeAttempts = 1;
        o.phonepeMerchantOrderId = "SSO-1-1";
        when(phonepe.orderStatus(any())).thenReturn(node(statusJson));
        return o;
    }

    @Test
    void phonePeCompletedForTheFullAmountIsPaid() {
        CustomerOrder o = phonePeOrder("{\"state\":\"COMPLETED\",\"amount\":149900,\"paymentDetails\":[{\"transactionId\":\"T1\",\"paymentMode\":\"UPI_QR\"}]}");
        assertThat(service.checkPhonePe("sso-1 ", PHONE).state()).isEqualTo("COMPLETED");
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PAID);
        assertThat(o.paymentRef).isEqualTo("T1");
        assertThat(o.paymentMethod).isEqualTo("upi");
    }

    @Test
    void phonePeShortPaymentPendingAndFailedAreNotPaid() {
        assertThat(phonePeOrder("{\"state\":\"COMPLETED\",\"amount\":100}").paymentStatus).isEqualTo(PaymentStatus.PENDING);
        assertThat(service.checkPhonePe("SSO-1", PHONE).state()).isEqualTo("FAILED");
        phonePeOrder("{\"state\":\"PENDING\"}");
        assertThat(service.checkPhonePe("SSO-1", PHONE).state()).isEqualTo("PENDING");
        CustomerOrder o = phonePeOrder("{\"state\":\"FAILED\"}");
        assertThat(service.checkPhonePe("SSO-1", PHONE).state()).isEqualTo("FAILED");
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PENDING);
    }

    @Test
    void phonePeWebhookRechecksTheAttemptAndIgnoresJunk() {
        CustomerOrder o = phonePeOrder("{\"state\":\"COMPLETED\",\"amount\":149900}");
        for (String junk : new String[] { null, "", "-1", "nodash" }) service.confirmPhonePeFromWebhook(junk);
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PENDING);
        service.confirmPhonePeFromWebhook("SSO-1-1");
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PAID);
    }

    // ---- paying again ----

    @Test
    void payingAgainUsesANewPhonePeAttemptButTheSameRazorpayOrder() {
        CustomerOrder o = phonePeOrder("{\"state\":\"FAILED\"}");
        service.retry("SSO-1", PHONE, Gateway.PHONEPE);
        assertThat(o.phonepeMerchantOrderId).isEqualTo("SSO-1-2");
        service.retry("SSO-1", PHONE, Gateway.RAZORPAY);
        verify(razorpay, never()).createOrder(any(), anyInt(), any());
    }

    @Test
    void paidAndCancelledOrdersCannotBePaidAgain() {
        CustomerOrder o = unpaid();
        o.status = Status.CANCELLED;
        refused(() -> service.retry("SSO-1", PHONE, null), 409, "cancelled");
        o.paymentStatus = PaymentStatus.PAID;
        refused(() -> service.retry("SSO-1", PHONE, null), 409, "already paid");
    }

    @Test
    void anEarlierAttemptThatWentThroughStopsASecondPayment() {
        CustomerOrder o = phonePeOrder("{\"state\":\"COMPLETED\",\"amount\":149900}");
        refused(() -> service.retry("SSO-1", PHONE, Gateway.PHONEPE), 409, "already paid");
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PAID);
        verify(phonepe, never()).createPayment(any(), anyLong(), any(), any());
    }

    @Test
    void phonePeBeingDownDoesNotBlockPayingWithRazorpay() {
        phonePeOrder("{}");
        when(phonepe.orderStatus(any())).thenThrow(new ApiException(org.springframework.http.HttpStatus.BAD_GATEWAY, "down"));
        assertThat(service.retry("SSO-1", PHONE, Gateway.RAZORPAY).payment().gateway()).isEqualTo("RAZORPAY");
    }

    @Test
    void aPaymentConfirmedWhileRetryingIsNeverOverwritten() {
        phonePeOrder("{\"state\":\"PENDING\"}");
        when(orders.startPhonePeAttempt(any(), anyInt(), any(), any())).thenReturn(0L); // the database says: no longer unpaid
        refused(() -> service.retry("SSO-1", PHONE, Gateway.PHONEPE), 409, "already paid");
        verify(orders, never()).save(any());
    }

    // ---- mill side ----

    @Test
    void moneyForACancelledOrderIsRecordedButTheOrderStaysCancelled() {
        CustomerOrder o = unpaid();
        o.status = Status.CANCELLED;
        service.confirmFromWebhook("order_1", "pay_1", "upi", 149900);
        assertThat(o.paymentStatus).isEqualTo(PaymentStatus.PAID); // so the mill sees a refund is due
        assertThat(o.status).isEqualTo(Status.CANCELLED);
        assertThat(o.paymentRef).isEqualTo("pay_1");
    }

    @Test
    void anOrderFromBeforeStepTimesExistedCanStillMoveOn() {
        CustomerOrder o = unpaid();
        o.paymentStatus = PaymentStatus.PAID;
        o.status = Status.PLACED;
        o.statusTimes = null;
        service.updateStatus("SSO-1", Status.PACKED);
        assertThat(o.statusTimes).containsOnlyKeys(Status.PACKED);
    }

    @Test
    void homeDeliveryNeedsAnAddress() {
        PlaceOrderRequest r = request(null, line(1, 1));
        refused(() -> service.place(new PlaceOrderRequest(r.name(), r.phone(), null, " ", r.city(), r.pincode(), null, null, null, r.items()), null), 400, "Address");
    }

    @Test
    void anUnpaidOrderCanOnlyBeCancelled() {
        CustomerOrder o = unpaid();
        for (Status s : new Status[] { Status.PLACED, Status.CONFIRMED, Status.PACKED, Status.DELIVERED }) {
            refused(() -> service.updateStatus("SSO-1", s), 409, "not paid yet");
        }
        assertThat(service.updateStatus("SSO-1", Status.CANCELLED).status).isEqualTo(Status.CANCELLED);
        o.paymentStatus = PaymentStatus.PAID;
        assertThat(service.updateStatus("SSO-1", Status.PACKED).status).isEqualTo(Status.PACKED);
    }

    @Test
    void trackingNeedsTheRightPhone() {
        unpaid();
        assertThat(service.findForCustomer(" sso-1 ", "09845012345").orderNo).isEqualTo("SSO-1");
        refused(() -> service.findForCustomer("SSO-1", "9845099999"), 404, "No order found");
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "12345", "5845012345", "98450123456", "abcdefghij" })
    void badMobileNumbersAreRefused(String phone) {
        refused(() -> OrderService.normalisePhone(phone), 400, "valid 10-digit");
    }
}
