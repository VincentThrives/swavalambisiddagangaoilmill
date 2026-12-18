package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import com.fasterxml.jackson.annotation.JsonIgnore;

import java.time.Instant;

/** A shopper's account. Logs in with mobile number + password. */
@Document("customers")
public class Customer {
    @Id
    public Long id;
    public String name;
    /** 10-digit Indian mobile number, the login id. */
    @Indexed(unique = true)
    public String phone;
    public String email;
    /** BCrypt hash; never sent to the browser. */
    @JsonIgnore
    public String passwordHash;
    public Instant createdAt = Instant.now();
}
