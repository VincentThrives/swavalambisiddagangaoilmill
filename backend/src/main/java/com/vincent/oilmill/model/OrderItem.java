package com.vincent.oilmill.model;

/** One line of an order, stored inside the order document (a snapshot of name, size and price at order time). */
public class OrderItem {
    public Long id;
    public Long variantId;
    public String productName;
    public String size;
    public String imageUrl;
    public int unitPrice;
    public int unitMrp;
    public int qty;
    public int lineTotal;
}
