package com.vincent.oilmill.config;

import com.vincent.oilmill.model.*;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoOperations;
import org.springframework.data.mongodb.core.mapping.event.BeforeConvertCallback;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

import static org.springframework.data.mongodb.core.query.Criteria.where;

/**
 * Gives every new document (and every new size / order line inside one) a numeric id, 1, 2, 3 …
 * per kind, from a small "counters" collection. This keeps the ids the website already uses
 * (product ids, size ids in carts, order line ids) exactly as they were with the SQL database.
 */
@Component
public class NumericIds implements BeforeConvertCallback<Object> {

    /** One counter document per kind: { _id: "orders", seq: 42 }. */
    public static class Counter {
        public String id;
        public long seq;
    }

    private final MongoOperations mongo;

    public NumericIds(@Lazy MongoOperations mongo) {
        this.mongo = mongo;
    }

    @Override
    public Object onBeforeConvert(Object entity, String collection) {
        if (entity instanceof Product p) {
            if (p.id == null) p.id = next("products");
            for (Variant v : p.variants) if (v.id == null) v.id = next("variants");
        } else if (entity instanceof CustomerOrder o) {
            if (o.id == null) o.id = next("orders");
            for (OrderItem i : o.items) if (i.id == null) i.id = next("order_items");
        } else if (entity instanceof Customer c) {
            if (c.id == null) c.id = next("customers");
        } else if (entity instanceof Address a) {
            if (a.id == null) a.id = next("addresses");
        } else if (entity instanceof Enquiry e) {
            if (e.id == null) e.id = next("enquiries");
        } else if (entity instanceof Review r) {
            if (r.id == null) r.id = next("reviews");
        } else if (entity instanceof StaffUser s) {
            if (s.id == null) s.id = next("staff_users");
        }
        return entity;
    }

    /** Atomically adds one to the counter and returns the new value (safe with several servers). */
    long next(String kind) {
        Counter c = mongo.findAndModify(
                new Query(where("_id").is(kind)),
                new Update().inc("seq", 1),
                FindAndModifyOptions.options().returnNew(true).upsert(true),
                Counter.class, "counters");
        return c.seq;
    }
}
