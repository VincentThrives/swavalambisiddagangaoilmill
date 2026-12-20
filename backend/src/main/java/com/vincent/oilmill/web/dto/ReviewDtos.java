package com.vincent.oilmill.web.dto;

import com.vincent.oilmill.model.Review;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;

public class ReviewDtos {
    public static final int MAX_PHOTOS = 3;

    /** Order number + mobile prove the purchase, exactly like order tracking. Photos are base64 JPEGs. */
    public record NewReview(
            @NotBlank(message = "Enter the mobile number used for the order") String phone,
            @NotNull(message = "Choose an oil") Long productId,
            @Min(value = 1, message = "Choose 1 to 5 stars") @Max(value = 5, message = "Choose 1 to 5 stars") int rating,
            @Size(max = 1000, message = "Please keep your review under 1000 letters") String comment,
            @Size(max = MAX_PHOTOS, message = "You can add up to 3 photos")
            List<@NotNull @Size(max = 1_400_000, message = "This photo is too big") String> photos) {}

    /** What every visitor can see: no full name, mobile or order number. */
    public record PublicReview(Long id, int rating, String comment, String reply, String name, String city,
                               String size, Instant createdAt, List<String> photos) {}

    /** stars[0] is the number of 1-star reviews … stars[4] the number of 5-star reviews. */
    public record ProductReviews(double average, int count, int[] stars, List<PublicReview> reviews) {}

    public record Rating(Long productId, double average, int count) {}

    /** One oil of an order, and the customer's review of it if they have written one. */
    public record Reviewable(Long productId, String productName, String size, String imageUrl,
                             Integer rating, Review.Status status) {}

    /** Only the fields that are sent are changed. An empty reply removes it. */
    public record Moderation(Review.Status status, @Size(max = 600, message = "Please keep the reply under 600 letters") String reply) {}

    /** The super admin's switches, and whether each message channel has its account details. */
    public record Options(boolean reviewPhotos, boolean reviewWhatsapp, boolean reviewSms, boolean whatsappReady, boolean smsReady, boolean assistant) {}

    /** Only the switches that are sent are changed. */
    public record OptionsChange(Boolean reviewPhotos, Boolean reviewWhatsapp, Boolean reviewSms, Boolean assistant) {}
}
