package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.Enquiry;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface EnquiryRepository extends MongoRepository<Enquiry, Long> {
    List<Enquiry> findAllByOrderByCreatedAtDesc();
}
