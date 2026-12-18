package com.vincent.oilmill.model;

import jakarta.persistence.*;

import java.time.Instant;

/** Contact form / bulk-order enquiry. */
@Entity
@Table(name = "enquiries")
public class Enquiry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String name;
    public String phone;
    public String kind;
    @Column(length = 2000)
    public String message;
    public boolean handled;
    public Instant createdAt = Instant.now();
}
