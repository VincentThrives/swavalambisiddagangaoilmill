package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

/** Switches the super admin can flip at any time. A single document. */
@Document("shop_options")
public class ShopOptions {
    public static final String ONLY = "shop";

    @Id
    public String id = ONLY;
    /** Customers can add photos to reviews, and photos show on the shop. Off until the owner turns it on. */
    public boolean reviewPhotos = false;
    /** Ask for a review by WhatsApp / SMS when an order is marked Delivered. */
    public boolean reviewWhatsapp = false;
    public boolean reviewSms = false;
    /** The chat and voice assistant on the shop. On unless the owner turns it off; the WhatsApp button shows instead. */
    public boolean assistant = true;
}
