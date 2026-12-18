package com.vincent.oilmill.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

import java.time.Instant;

/** A shopper's account. Logs in with mobile number + password. */
@Entity
@Table(name = "customers")
public class Customer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false, length = 80)
    public String name;
    /** 10-digit Indian mobile number, the login id. */
    @Column(nullable = false, unique = true, length = 10)
    public String phone;
    @Column(length = 120)
    public String email;
    /** BCrypt hash; never sent to the browser. */
    @JsonIgnore
    @Column(nullable = false)
    public String passwordHash;
    public Instant createdAt = Instant.now();
}
