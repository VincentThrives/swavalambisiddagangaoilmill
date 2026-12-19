package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** A buyer's review of one oil from one delivered order. Hidden from the shop until the mill approves it. */
@Document("reviews")
@CompoundIndex(name = "one_per_oil_per_order", def = "{'orderNo': 1, 'productId': 1}", unique = true)
public class Review {
    public enum Status { PENDING, APPROVED, HIDDEN }

    @Id
    public Long id;

    public String orderNo;
    @Indexed
    public Long productId;
    public String productName;
    public String size;

    /** Full name and mobile are for the mill only; the shop shows the first name and town. */
    public String customerName;
    public String phone;
    public String city;

    /** 1 to 5 stars. */
    public int rating;
    public String comment;
    /** The mill's public answer, shown under the review. */
    public String reply;
    /** Ids of the customer's photos, stored in "review_photos". */
    public List<String> photos = new ArrayList<>();

    public Status status = Status.PENDING;
    public Instant createdAt = Instant.now();
}
