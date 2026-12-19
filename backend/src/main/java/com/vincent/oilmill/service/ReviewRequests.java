package com.vincent.oilmill.service;

import com.vincent.oilmill.model.CustomerOrder;
import com.vincent.oilmill.model.ShopOptions;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.mongodb.core.MongoOperations;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.Instant;

import static org.springframework.data.mongodb.core.query.Criteria.where;

/** Asks the customer for a review once, when the mill marks the order Delivered, on each channel that is switched on. */
@Service
public class ReviewRequests {
    private static final Logger log = LoggerFactory.getLogger(ReviewRequests.class);

    private interface Send { void to(String phone, String firstName, String orderNo) throws IOException, InterruptedException; }

    private final ShopOptionsService options;
    private final ReviewMessenger messenger;
    private final MongoOperations mongo;

    public ReviewRequests(ShopOptionsService options, ReviewMessenger messenger, MongoOperations mongo) {
        this.options = options;
        this.messenger = messenger;
        this.mongo = mongo;
    }

    /** Returns at once; messages go out in the background, so a slow provider never holds up the dashboard. */
    public void delivered(CustomerOrder o) {
        ShopOptions on = options.get();
        if (on.reviewWhatsapp && messenger.whatsappReady()) Thread.startVirtualThread(() -> once(o, "reviewAskedWhatsapp", messenger::whatsapp));
        if (on.reviewSms && messenger.smsReady()) Thread.startVirtualThread(() -> once(o, "reviewAskedSms", messenger::sms));
    }

    /** Marks the order first, so changing the status back and forth can never message the customer twice. */
    private void once(CustomerOrder o, String field, Send send) {
        var claimed = mongo.updateFirst(new Query(where("_id").is(o.id).and(field).is(null)),
                Update.update(field, Instant.now()), CustomerOrder.class);
        if (claimed.getModifiedCount() == 0) return;
        try {
            send.to(o.phone, ReviewService.firstName(o.customerName), o.orderNo);
        } catch (Exception e) {
            log.error("Review request ({}) failed for {}: {}", field, o.orderNo, e.getMessage());
            mongo.updateFirst(new Query(where("_id").is(o.id)), new Update().unset(field), CustomerOrder.class);
        }
    }
}
