package com.vincent.oilmill.model;

/** One can size of a product. Stored inside the product document. */
public class Variant {
    /** Numeric id, unique across all products (carts and orders refer to it). */
    public Long id;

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
