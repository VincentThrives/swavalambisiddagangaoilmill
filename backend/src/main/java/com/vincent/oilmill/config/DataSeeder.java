package com.vincent.oilmill.config;

import com.vincent.oilmill.model.Product;
import com.vincent.oilmill.repo.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Seeds the catalogue on first start with the mill's current range and prices
 * (taken from the live site, Dec 2026). Edit prices later from the admin panel.
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private static final String CDN = "https://res.cloudinary.com/yj4wptbz/image/upload/";
    private final ProductRepository products;

    public DataSeeder(ProductRepository products) {
        this.products = products;
    }

    @Override
    public void run(String... args) {
        if (products.count() > 0) return;

        seed(1, "groundnut-oil", "Groundnut Oil", "ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ", "Best seller", "#d9a441",
                "The everyday hero of a Karnataka kitchen",
                "Wood-pressed from hand-sorted groundnuts. Nutty aroma, golden colour and a high smoke point that handles deep frying, bajji and tadka without breaking down.",
                "Deep frying, tadka, palya, chutneys",
                List.of("Rich in Vitamin E", "High smoke point", "Natural nutty aroma"),
                // The mill's own can and tin photos, with the warehouse behind them replaced by groundnuts
                // (free Unsplash photo). Originals: v1788698017/.../ugf8nnavdggrturd1wxc.jpg and v1788698026/.../jsmfvak9nbqikkwuizgl.jpg
                "/img/products/groundnut-5l-scene.webp", 1400, 2000,
                "/img/products/groundnut-15l-scene.webp", 4200, 4459);

        seed(2, "sunflower-oil", "Sunflower Oil", "ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ", null, "#f2c14e",
                "Light, clean and gentle on the palate",
                "Cold pressed sunflower oil with a light body and mild taste. A good all-rounder for families who prefer a neutral flavour.",
                "Daily cooking, baking, salads",
                List.of("Light texture", "Mild, neutral taste", "Source of Vitamin E"),
                // The mill's uploaded sunflower photos showed coconut cans: its real can photos relabelled for sunflower, in front of a sunflower field photo (free Unsplash).
                "/img/products/sunflower-5l-scene.webp", 1360, 1500,
                "/img/products/sunflower-15l-scene.webp", 4080, 4300);

        seed(3, "gingelly-sesame-oil", "Gingelly / Sesame Oil", "ಎಳ್ಳೆಣ್ಣೆ", "Traditional", "#a8692c",
                "The oil of rituals, pooja lamps and oil baths",
                "Pressed slowly from clean sesame seeds. Deep aroma for pickles and podis, and the traditional choice for deepam and abhyanga oil baths.",
                "Pickles, podi, deepam, oil bath",
                List.of("Rich in antioxidants", "Long natural shelf life", "Ayurvedic favourite"),
                // The uploaded sesame photos showed groundnut cans: its real can photos relabelled for gingelly, in front of a sesame seed photo (free Unsplash).
                "/img/products/sesame-5l-scene.webp", 1950, 2200,
                "/img/products/sesame-15l-scene.webp", 5850, 6600);

        seed(4, "safflower-oil", "Safflower Oil", "ಕುಸುಬೆ ಎಣ್ಣೆ", "Heart friendly", "#e0b84f",
                "Kusube oil, a North Karnataka staple",
                "Cold pressed kusube oil, light in colour and taste. Favoured for heart-conscious cooking and everyday rotis and palyas.",
                "Rotis, palya, heart-conscious cooking",
                List.of("Low in saturated fat", "Light and clean", "Rich in unsaturated fats"),
                // The mill's uploaded safflower photos showed coconut cans. These are its real can photos
                // relabelled for safflower, in front of safflower blooms (free Pexels photo), until real photos are taken.
                "/img/products/safflower-5l-scene.webp", 1750, 2000,
                "/img/products/safflower-15l-scene.webp", 5250, 5500);

        seed(5, "coconut-oil", "Coconut Oil", "ತೆಂಗಿನ ಎಣ್ಣೆ", null, "#e9e2c9",
                "Pure copra oil for kitchen, hair and skin",
                "Pressed from sun-dried copra. Clean coconut aroma for coastal cooking, and pure enough for hair and skin care.",
                "Coastal cooking, sweets, hair and skin",
                List.of("Natural MCTs", "Hair and skin care", "Sun-dried copra"),
                "v1788610423/ss-oil-mill/products/xqlecc1rjy2iwctt8ts9.jpg", 2200, 2350,
                "v1788610448/ss-oil-mill/products/cpwg2p7mx56slvdava6v.jpg", 6600, 6900);

        seed(6, "mustard-oil", "Mustard Oil", "ಸಾಸಿವೆ ಎಣ್ಣೆ", null, "#c98a1e",
                "Bold, pungent and full of character",
                "Kachi ghani style mustard oil with its signature pungency. Ideal for pickles, marinades and North Indian dishes.",
                "Pickles, marinades, North Indian cooking",
                List.of("Signature pungency", "Rich in omega-3", "Natural preservative for pickles"),
                "v1788697153/ss-oil-mill/products/dyp0xysvkwsdkt6mizpk.jpg", 1350, 1500,
                "v1788697585/ss-oil-mill/products/vghbwlcn7ekpoipf16op.jpg", 4050, 4500);
    }

    /** Cloudinary id → full URL; a path starting with "/" is one of the site's own images. */
    private static String url(String img) {
        if (img == null) return null;
        return img.startsWith("/") ? img : CDN + img;
    }

    private void seed(int order, String slug, String name, String nameKn, String badge, String accent,
                      String tagline, String description, String bestFor, List<String> benefits,
                      String img5, int price5, int mrp5, String img15, int price15, int mrp15) {
        Product p = new Product();
        p.sortOrder = order;
        p.slug = slug;
        p.name = name;
        p.nameKn = nameKn;
        p.badge = badge;
        p.accent = accent;
        p.tagline = tagline;
        p.description = description;
        p.bestFor = bestFor;
        p.benefits.addAll(benefits);
        // No photo: the site draws an illustrated can with the right name until one is uploaded in the admin page.
        p.imageUrl = url(img5);
        p.addVariant("5L", 5, price5, mrp5, url(img5));
        p.addVariant("15L", 15, price15, mrp15, url(img15));
        products.save(p);
    }
}
