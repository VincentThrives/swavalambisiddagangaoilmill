package com.vincent.oilmill.model;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
public class CustomerOrder {
    /** AWAITING_PAYMENT orders are not real orders yet: the mill only acts on PLACED and later. */
    public enum Status { AWAITING_PAYMENT, PLACED, CONFIRMED, PACKED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED }
    public enum Fulfilment { DELIVERY, PICKUP }
    public enum PaymentStatus { PENDING, PAID }
    public enum Gateway { PHONEPE, RAZORPAY }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(unique = true, nullable = false)
    public String orderNo;

    /** Set when the order was placed while logged in; links it to "My orders". */
    public Long customerId;
    public String customerName;
    public String phone;
    public String email;

    @Column(length = 1000)
    public String address;
    public String city;
    public String pincode;

    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    public Fulfilment fulfilment = Fulfilment.DELIVERY;

    @Column(length = 1000)
    public String notes;

    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    public Status status = Status.AWAITING_PAYMENT;

    // ---- online payment (PhonePe or Razorpay) ----
    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    public PaymentStatus paymentStatus = PaymentStatus.PENDING;
    /** Gateway of the latest payment attempt (or the one that succeeded). */
    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    public Gateway gateway;
    /** Gateway's transaction / payment id of the successful payment. */
    public String paymentRef;
    @Column(unique = true)
    public String razorpayOrderId;
    public String razorpayPaymentId;
    /** PhonePe needs a fresh merchantOrderId per attempt: ORDERNO-1, ORDERNO-2 … */
    public String phonepeMerchantOrderId;
    public int phonepeAttempts;
    /** upi, card, netbanking, wallet… as reported by Razorpay. */
    public String paymentMethod;
    public Instant paidAt;

    public int subtotal;
    public int deliveryFee;
    public int total;
    public int savings;

    public Instant createdAt = Instant.now();
    public Instant updatedAt = Instant.now();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    public List<OrderItem> items = new ArrayList<>();
}
