package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

/** One customer photo (a small JPEG), kept apart from the review so lists of reviews stay light. */
@Document("review_photos")
public class ReviewPhoto {
    /** Random, so photos cannot be found by counting. */
    @Id
    public String id;
    public byte[] data;
}
