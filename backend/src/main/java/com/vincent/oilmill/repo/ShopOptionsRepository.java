package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.ShopOptions;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ShopOptionsRepository extends MongoRepository<ShopOptions, String> {
}
