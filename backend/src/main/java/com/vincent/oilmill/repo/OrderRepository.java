package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.CustomerOrder;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.data.mongodb.repository.Update;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends MongoRepository<CustomerOrder, Long> {
    Optional<CustomerOrder> findByOrderNo(String orderNo);
    List<CustomerOrder> findAllByOrderByCreatedAtDesc();
    List<CustomerOrder> findByPhoneOrderByCreatedAtDesc(String phone);
    List<CustomerOrder> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    boolean existsByOrderNo(String orderNo);
    Optional<CustomerOrder> findByRazorpayOrderId(String razorpayOrderId);

    /**
     * Records a new payment attempt only while the order is still unpaid, touching nothing else. A payment that is
     * confirmed while the gateway was being called can therefore never be overwritten. Returns 0 if it was already paid.
     */
    @Query("{ '_id': ?0, 'paymentStatus': 'PENDING' }")
    @Update("{ '$set': { 'gateway': 'PHONEPE', 'phonepeAttempts': ?1, 'phonepeMerchantOrderId': ?2, 'updatedAt': ?3 } }")
    long startPhonePeAttempt(Long id, int attempts, String merchantOrderId, Instant now);

    @Query("{ '_id': ?0, 'paymentStatus': 'PENDING' }")
    @Update("{ '$set': { 'gateway': 'RAZORPAY', 'razorpayOrderId': ?1, 'updatedAt': ?2 } }")
    long startRazorpayAttempt(Long id, String razorpayOrderId, Instant now);
}
