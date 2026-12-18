package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

/** An oil, with its can sizes stored inside it (5L, 15L). */
@Document("products")
public class Product {
    /** Numeric id kept from the SQL version, so links, carts and the admin page are unchanged. */
    @Id
    public Long id;

    @Indexed(unique = true)
    public String slug;

    public String name;

    /** Kannada name shown under the English name. */
    public String nameKn;

    public String tagline;

    public String description;

    /** Short "best for" text, e.g. "Deep frying, tadka, chutneys". */
    public String bestFor;

    public String imageUrl;

    /** Hex colour used for the card glow, matched to the oil's tone. */
    public String accent;

    /** Optional ribbon such as "Best seller". */
    public String badge;

    public int sortOrder;

    public boolean active = true;

    public List<String> benefits = new ArrayList<>();

    /** Sizes, smallest first. Each size has its own numeric id (used by carts and orders). */
    public List<Variant> variants = new ArrayList<>();

    public Variant addVariant(String size, double litres, int price, int mrp, String imageUrl) {
        Variant v = new Variant();
        v.size = size;
        v.litres = litres;
        v.price = price;
        v.mrp = mrp;
        v.imageUrl = imageUrl;
        variants.add(v);
        return v;
    }
}
