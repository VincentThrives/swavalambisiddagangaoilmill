package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.CustomerOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {
    Optional<CustomerOrder> findByOrderNo(String orderNo);
    List<CustomerOrder> findAllByOrderByCreatedAtDesc();
    List<CustomerOrder> findByPhoneOrderByCreatedAtDesc(String phone);
    List<CustomerOrder> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    boolean existsByOrderNo(String orderNo);
    Optional<CustomerOrder> findByRazorpayOrderId(String razorpayOrderId);
}
