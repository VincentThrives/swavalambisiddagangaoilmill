package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.CustomerOrder;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends MongoRepository<CustomerOrder, Long> {
    Optional<CustomerOrder> findByOrderNo(String orderNo);
    List<CustomerOrder> findAllByOrderByCreatedAtDesc();
    List<CustomerOrder> findByPhoneOrderByCreatedAtDesc(String phone);
    List<CustomerOrder> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    boolean existsByOrderNo(String orderNo);
    Optional<CustomerOrder> findByRazorpayOrderId(String razorpayOrderId);
}
