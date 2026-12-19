package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;


import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Document("orders")
public class CustomerOrder {
    /** AWAITING_PAYMENT orders are not real orders yet: the mill only acts on PLACED and later. */
    public enum Status { AWAITING_PAYMENT, PLACED, CONFIRMED, PACKED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED }
    public enum Fulfilment { DELIVERY, PICKUP }
    public enum PaymentStatus { PENDING, PAID }
    public enum Gateway { PHONEPE, RAZORPAY }

    @Id
    public Long id;

    @Indexed(unique = true)
    public String orderNo;

    /** Set when the order was placed while logged in; links it to "My orders". */
    @Indexed
    public Long customerId;
    public String customerName;
    public String phone;
    public String email;

    public String address;
    public String city;
    public String pincode;

    public Fulfilment fulfilment = Fulfilment.DELIVERY;

    public String notes;

    public Status status = Status.AWAITING_PAYMENT;
    /** When each step was reached. Orders from before this was recorded have no entries. */
    public Map<Status, Instant> statusTimes = new TreeMap<>();

    /** Every status change goes through here, so the times shown to the customer always match the status. */
    public void moveTo(Status next) {
        if (statusTimes == null) statusTimes = new TreeMap<>();
        status = next;
        updatedAt = Instant.now();
        // Going back (a wrong tap): the later steps have not happened after all.
        statusTimes.keySet().removeIf(s -> s.compareTo(next) > 0);
        if (next != Status.AWAITING_PAYMENT) statusTimes.putIfAbsent(next, updatedAt);
    }

    // ---- online payment (PhonePe or Razorpay) ----
    public PaymentStatus paymentStatus = PaymentStatus.PENDING;
    /** Gateway of the latest payment attempt (or the one that succeeded). */
    public Gateway gateway;
    /** Gateway's transaction / payment id of the successful payment. */
    public String paymentRef;
    @Indexed(unique = true, sparse = true)
    public String razorpayOrderId;
    public String razorpayPaymentId;
    /** PhonePe needs a fresh merchantOrderId per attempt: ORDERNO-1, ORDERNO-2 … */
    public String phonepeMerchantOrderId;
    public int phonepeAttempts;
    /** upi, card, netbanking, wallet… as reported by Razorpay. */
    public String paymentMethod;
    public Instant paidAt;

    /** When the customer was asked for a review on each channel (null = not asked). */
    public Instant reviewAskedWhatsapp;
    public Instant reviewAskedSms;

    public int subtotal;
    public int deliveryFee;
    public int total;
    public int savings;

    public Instant createdAt = Instant.now();
    public Instant updatedAt = Instant.now();

    /** The order lines, stored inside the order. */
    public List<OrderItem> items = new ArrayList<>();
}
