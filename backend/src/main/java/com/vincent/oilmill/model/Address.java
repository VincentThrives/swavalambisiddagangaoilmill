package com.vincent.oilmill.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

/** A saved delivery address in a customer's profile. */
@Entity
@Table(name = "addresses", indexes = @Index(columnList = "customer_id"))
public class Address {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @JsonIgnore
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    public Customer customer;
    /** e.g. Home, Office, Shop */
    @Column(length = 30)
    public String label;
    @Column(length = 80)
    public String name;
    @Column(length = 10)
    public String phone;
    @Column(length = 600)
    public String address;
    @Column(length = 60)
    public String city;
    @Column(length = 6)
    public String pincode;
    public boolean isDefault;
}
