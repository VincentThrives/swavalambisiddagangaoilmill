package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.Product;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends MongoRepository<Product, Long> {
    List<Product> findByActiveTrueOrderBySortOrderAsc();
    List<Product> findAllByOrderBySortOrderAsc();
    Optional<Product> findBySlug(String slug);

    /** The product that has the size with this id (sizes are stored inside products). */
    Optional<Product> findByVariantsId(Long variantId);
}
