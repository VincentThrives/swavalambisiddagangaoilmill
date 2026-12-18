package com.vincent.oilmill.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "order_items")
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "order_id")
    public CustomerOrder order;

    public Long variantId;
    public String productName;
    public String size;
    public String imageUrl;
    public int unitPrice;
    public int unitMrp;
    public int qty;
    public int lineTotal;
}
