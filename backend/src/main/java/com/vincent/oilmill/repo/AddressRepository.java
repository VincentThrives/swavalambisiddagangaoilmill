package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.Address;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface AddressRepository extends MongoRepository<Address, Long> {
    List<Address> findByCustomerIdOrderByIsDefaultDescIdAsc(Long customerId);
    Optional<Address> findByIdAndCustomerId(Long id, Long customerId);
    long countByCustomerId(Long customerId);
}
