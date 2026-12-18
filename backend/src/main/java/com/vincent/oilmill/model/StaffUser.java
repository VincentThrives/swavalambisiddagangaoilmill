package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import com.fasterxml.jackson.annotation.JsonIgnore;

import java.time.Instant;

/** A mill admin login, created and managed by the super admin. */
@Document("staff_users")
public class StaffUser {
    @Id
    public Long id;
    /** Kept unique ignoring case by the service; usernameKey (lower-case) carries the database index. */
    public String username;

    @JsonIgnore
    @Indexed(unique = true)
    public String usernameKey;
    public String name;
    @JsonIgnore
    public String passwordHash;
    /** Disabled admins cannot log in, and their open sessions stop working. */
    public boolean active = true;
    /** Bumped on password reset / disable, so older login tokens stop working at once. */
    @JsonIgnore
    public int tokenVersion;
    public Instant createdAt = Instant.now();
    public Instant lastLoginAt;
}
