package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;


import java.time.Instant;

/** Contact form / bulk-order enquiry. */
@Document("enquiries")
public class Enquiry {
    @Id
    public Long id;
    public String name;
    public String phone;
    public String kind;
    public String message;
    public boolean handled;
    public Instant createdAt = Instant.now();
}
