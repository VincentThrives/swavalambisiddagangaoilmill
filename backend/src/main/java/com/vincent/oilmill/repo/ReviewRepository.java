package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.Review;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ReviewRepository extends MongoRepository<Review, Long> {
    List<Review> findAllByOrderByCreatedAtDesc();
    List<Review> findByProductIdAndStatusOrderByCreatedAtDesc(Long productId, Review.Status status);
    List<Review> findByOrderNo(String orderNo);
    boolean existsByOrderNoAndProductId(String orderNo, Long productId);
    boolean existsByPhotosAndStatus(String photoId, Review.Status status);
    long countByStatus(Review.Status status);
}
