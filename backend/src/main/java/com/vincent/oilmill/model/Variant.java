package com.vincent.oilmill.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "variants")
public class Variant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id")
    public Product product;

    /** Display size, e.g. "5L". */
    public String size;
    public double litres;
    /** Selling price in rupees. */
    public int price;
    /** MRP in rupees (shown struck through when above price). */
    public int mrp;
    public boolean inStock = true;
    public String imageUrl;
}
