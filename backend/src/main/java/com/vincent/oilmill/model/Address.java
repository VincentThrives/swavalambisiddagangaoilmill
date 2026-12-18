package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import com.fasterxml.jackson.annotation.JsonIgnore;

/** A saved delivery address in a customer's profile. */
@Document("addresses")
public class Address {
    @Id
    public Long id;
    /** Owner of the address (never sent to the browser). */
    @JsonIgnore
    @Indexed
    public Long customerId;
    /** e.g. Home, Office, Shop */
    public String label;
    public String name;
    public String phone;
    public String address;
    public String city;
    public String pincode;
    public boolean isDefault;
}
