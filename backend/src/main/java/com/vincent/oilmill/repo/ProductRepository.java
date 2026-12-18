package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByActiveTrueOrderBySortOrderAsc();
    List<Product> findAllByOrderBySortOrderAsc();
    Optional<Product> findBySlug(String slug);
}
