package com.vincent.oilmill.service;

import com.vincent.oilmill.model.*;
import com.vincent.oilmill.repo.*;
import com.vincent.oilmill.web.ApiException;
import com.vincent.oilmill.web.dto.ReviewDtos.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.MongoOperations;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

import static org.springframework.data.mongodb.core.query.Criteria.where;

/** Reviews from people who really bought the oil. Nothing is public until the mill approves it. */
@Service
public class ReviewService {
    /** Newest approved reviews sent to the shop; the average and star counts always cover all of them. */
    private static final int SHOWN = 100;

    private final ReviewRepository reviews;
    private final ReviewPhotoRepository photos;
    private final ShopOptionsService options;
    private final ProductRepository products;
    private final OrderService orders;
    private final ReviewPhotoCleaner cleaner;
    private final MongoOperations mongo;

    public ReviewService(ReviewRepository reviews, ReviewPhotoRepository photos, ShopOptionsService options,
                         ProductRepository products, OrderService orders, ReviewPhotoCleaner cleaner, MongoOperations mongo) {
        this.reviews = reviews;
        this.photos = photos;
        this.options = options;
        this.products = products;
        this.orders = orders;
        this.cleaner = cleaner;
        this.mongo = mongo;
    }

    /** Turning photos off hides them on the shop but keeps them, so turning it on brings them back. */
    private boolean photosOn() {
        return options.get().reviewPhotos;
    }

    // ---- shop ----

    public ProductReviews forProduct(String slug) {
        Product p = products.findBySlug(slug).filter(x -> x.active)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        List<Review> all = reviews.findByProductIdAndStatusOrderByCreatedAtDesc(p.id, Review.Status.APPROVED);
        int[] stars = new int[5];
        all.forEach(r -> stars[r.rating - 1]++);
        double avg = all.stream().mapToInt(r -> r.rating).average().orElse(0);
        boolean withPhotos = photosOn();
        return new ProductReviews(round(avg), all.size(), stars, all.stream().limit(SHOWN)
                .map(r -> new PublicReview(r.id, r.rating, r.comment, r.reply, firstName(r.customerName), r.city,
                        r.size, r.createdAt, withPhotos ? r.photos : List.of()))
                .toList());
    }

    /** Average stars per oil, for the cards on the home page. */
    public List<Rating> ratings() {
        record Row(Long id, double average, int count) {}
        return mongo.aggregate(Aggregation.newAggregation(
                        Aggregation.match(where("status").is(Review.Status.APPROVED.name())),
                        Aggregation.group("productId").avg("rating").as("average").count().as("count")),
                "reviews", Row.class).getMappedResults().stream()
                .map(r -> new Rating(r.id(), round(r.average()), r.count())).toList();
    }

    public byte[] publicPhoto(String id) {
        if (!photosOn() || !reviews.existsByPhotosAndStatus(id, Review.Status.APPROVED)) throw noPhoto();
        return photo(id);
    }

    // ---- the buyer ----

    /** The oils in this order, each once even if bought in two sizes. Empty until the order is delivered. */
    public List<Reviewable> forOrder(String orderNo, String phone) {
        CustomerOrder o = orders.findForCustomer(orderNo, phone);
        if (o.status != CustomerOrder.Status.DELIVERED) return List.of();
        Map<Long, Review> done = reviews.findByOrderNo(o.orderNo).stream().collect(Collectors.toMap(r -> r.productId, r -> r));
        Map<Long, Reviewable> out = new LinkedHashMap<>();
        for (OrderItem i : o.items) {
            products.findByVariantsId(i.variantId).ifPresent(p -> {
                Review r = done.get(p.id);
                out.putIfAbsent(p.id, new Reviewable(p.id, p.name, i.size, i.imageUrl,
                        r == null ? null : r.rating, r == null ? null : r.status));
            });
        }
        return List.copyOf(out.values());
    }

    public Reviewable add(String orderNo, NewReview in) {
        CustomerOrder o = orders.findForCustomer(orderNo, in.phone());
        if (o.status != CustomerOrder.Status.DELIVERED) {
            throw new ApiException(HttpStatus.CONFLICT, "You can review this oil after it is delivered");
        }
        Reviewable item = forOrder(orderNo, in.phone()).stream().filter(x -> x.productId().equals(in.productId())).findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "This oil is not in your order"));
        if (item.status() != null) throw already();
        List<String> sent = in.photos() == null ? List.of() : in.photos();
        if (!sent.isEmpty() && !photosOn()) {
            throw new ApiException(HttpStatus.CONFLICT, "Photos are turned off right now. Please send your review without photos.");
        }
        // Every photo is checked before any is stored.
        List<byte[]> clean = sent.stream().map(cleaner::clean).toList();

        Review r = new Review();
        r.orderNo = o.orderNo;
        r.productId = item.productId();
        r.productName = item.productName();
        r.size = item.size();
        r.customerName = o.customerName;
        r.phone = o.phone;
        r.city = o.city;
        r.rating = in.rating();
        r.comment = blankToNull(in.comment());
        for (byte[] data : clean) {
            ReviewPhoto p = new ReviewPhoto();
            p.id = UUID.randomUUID().toString();
            p.data = data;
            photos.save(p);
            r.photos.add(p.id);
        }
        try {
            reviews.save(r);
        } catch (DuplicateKeyException e) { // tapped twice: the first one counts
            photos.deleteAllById(r.photos);
            throw already();
        }
        return new Reviewable(r.productId, r.productName, r.size, item.imageUrl(), r.rating, r.status);
    }

    // ---- the mill ----

    public List<Review> all() {
        return reviews.findAllByOrderByCreatedAtDesc();
    }

    public long waiting() {
        return reviews.countByStatus(Review.Status.PENDING);
    }

    public Review moderate(Long id, Moderation m) {
        Review r = find(id);
        if (m.status() != null) r.status = m.status();
        if (m.reply() != null) r.reply = blankToNull(m.reply());
        return reviews.save(r);
    }

    /** Removes one unsuitable photo for good, so the rest of the review can still be approved. */
    public Review removePhoto(Long id, String photoId) {
        Review r = find(id);
        if (!r.photos.remove(photoId)) throw noPhoto();
        reviews.save(r);
        photos.deleteById(photoId);
        return r;
    }

    public byte[] photo(String id) {
        return photos.findById(id).map(p -> p.data).orElseThrow(ReviewService::noPhoto);
    }

    private Review find(Long id) {
        return reviews.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Review not found"));
    }

    private static ApiException already() {
        return new ApiException(HttpStatus.CONFLICT, "You have already reviewed this oil. Thank you!");
    }

    private static ApiException noPhoto() {
        return new ApiException(HttpStatus.NOT_FOUND, "Photo not found");
    }

    static String firstName(String full) {
        return full == null || full.isBlank() ? "Customer" : full.trim().split("\\s+")[0];
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static double round(double v) {
        return Math.round(v * 10) / 10.0;
    }
}
