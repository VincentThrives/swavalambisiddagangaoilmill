package com.vincent.oilmill.web.dto;

import java.util.List;

/** Admin edit of a product. Null fields are left unchanged. */
public record ProductUpdate(String name, String nameKn, String tagline, String description, String bestFor,
                            String imageUrl, String badge, Boolean active, Integer sortOrder,
                            List<VariantUpdate> variants) {
    public record VariantUpdate(Long id, Integer price, Integer mrp, Boolean inStock, String imageUrl) {}
}
