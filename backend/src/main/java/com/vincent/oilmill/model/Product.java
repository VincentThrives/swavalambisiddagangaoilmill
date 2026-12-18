package com.vincent.oilmill.model;

import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "products")
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(unique = true, nullable = false)
    public String slug;

    @Column(nullable = false)
    public String name;

    /** Kannada name shown under the English name. */
    public String nameKn;

    public String tagline;

    @Column(length = 2000)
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

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_benefits", joinColumns = @JoinColumn(name = "product_id"))
    @Column(name = "benefit")
    @OrderColumn(name = "pos")
    public List<String> benefits = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("litres ASC")
    public List<Variant> variants = new ArrayList<>();

    public Variant addVariant(String size, double litres, int price, int mrp, String imageUrl) {
        Variant v = new Variant();
        v.size = size;
        v.litres = litres;
        v.price = price;
        v.mrp = mrp;
        v.imageUrl = imageUrl;
        v.product = this;
        variants.add(v);
        return v;
    }
}
