package com.vincent.oilmill.web.dto;

import com.vincent.oilmill.model.CustomerOrder;

/** The saved order plus what the browser needs to start payment. */
public record CheckoutResponse(CustomerOrder order, Payment payment) {
    /**
     * gateway RAZORPAY: open Razorpay Checkout with keyId + razorpayOrderId.
     * gateway PHONEPE: send the customer to redirectUrl.
     * mock: local test mode, no real payment.
     */
    public record Payment(String gateway, boolean mock, String keyId, String razorpayOrderId, String redirectUrl,
                          long amount, String currency, String name, String contact, String email) {}
}
