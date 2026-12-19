package com.vincent.oilmill.web;

import com.vincent.oilmill.model.Review;
import com.vincent.oilmill.service.ReviewService;
import com.vincent.oilmill.service.ShopOptionsService;
import com.vincent.oilmill.web.dto.ReviewDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;

/** Reviews: open to read, written with order number + mobile, managed under /api/admin and /api/superadmin. */
@RestController
@RequestMapping("/api")
public class ReviewController {
    private final ReviewService reviews;
    private final ShopOptionsService options;

    public ReviewController(ReviewService reviews, ShopOptionsService options) {
        this.reviews = reviews;
        this.options = options;
    }

    @GetMapping("/products/{slug}/reviews")
    public ProductReviews forProduct(@PathVariable String slug) {
        return reviews.forProduct(slug);
    }

    @GetMapping("/reviews/ratings")
    public List<Rating> ratings() {
        return reviews.ratings();
    }

    @GetMapping("/reviews/photos/{id}")
    public ResponseEntity<byte[]> photo(@PathVariable String id) {
        // Short, so a photo the mill hides soon disappears from browsers too.
        return jpeg(reviews.publicPhoto(id), CacheControl.maxAge(Duration.ofHours(1)).cachePublic());
    }

    @GetMapping("/orders/{orderNo}/reviews")
    public List<Reviewable> forOrder(@PathVariable String orderNo, @RequestParam String phone) {
        return reviews.forOrder(orderNo, phone);
    }

    @PostMapping("/orders/{orderNo}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public Reviewable add(@PathVariable String orderNo, @Valid @RequestBody NewReview in) {
        return reviews.add(orderNo, in);
    }

    // ---- mill staff ----

    @GetMapping("/admin/reviews")
    public List<Review> all() {
        return reviews.all();
    }

    @PatchMapping("/admin/reviews/{id}")
    public Review moderate(@PathVariable Long id, @Valid @RequestBody Moderation m) {
        return reviews.moderate(id, m);
    }

    @GetMapping("/admin/reviews/photos/{id}")
    public ResponseEntity<byte[]> anyPhoto(@PathVariable String id) {
        return jpeg(reviews.photo(id), CacheControl.noStore());
    }

    @DeleteMapping("/admin/reviews/{id}/photos/{photoId}")
    public Review removePhoto(@PathVariable Long id, @PathVariable String photoId) {
        return reviews.removePhoto(id, photoId);
    }

    @GetMapping("/superadmin/options")
    public Options options() {
        return options.view();
    }

    @PatchMapping("/superadmin/options")
    public Options change(@RequestBody OptionsChange c) {
        return options.change(c);
    }

    private static ResponseEntity<byte[]> jpeg(byte[] data, CacheControl cache) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).cacheControl(cache).body(data);
    }
}
