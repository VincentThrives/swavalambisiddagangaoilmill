package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.Variant;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VariantRepository extends JpaRepository<Variant, Long> {
}
