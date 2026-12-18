package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.StaffUser;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface StaffUserRepository extends MongoRepository<StaffUser, Long> {
    /** usernameKey is the lower-case username, so lookups ignore case without a regex. */
    Optional<StaffUser> findByUsernameKey(String usernameKey);
    boolean existsByUsernameKey(String usernameKey);
    List<StaffUser> findAllByOrderByCreatedAtAsc();
}
