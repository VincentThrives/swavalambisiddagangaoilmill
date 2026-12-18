package com.vincent.oilmill.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

import java.time.Instant;

/** A mill admin login, created and managed by the super admin. */
@Entity
@Table(name = "staff_users")
public class StaffUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false, unique = true, length = 40)
    public String username;
    @Column(nullable = false, length = 80)
    public String name;
    @JsonIgnore
    @Column(nullable = false)
    public String passwordHash;
    /** Disabled admins cannot log in, and their open sessions stop working. */
    public boolean active = true;
    /** Bumped on password reset / disable, so older login tokens stop working at once. */
    @JsonIgnore
    public int tokenVersion;
    public Instant createdAt = Instant.now();
    public Instant lastLoginAt;
}
