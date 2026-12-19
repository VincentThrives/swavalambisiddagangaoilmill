package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.ReviewPhoto;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ReviewPhotoRepository extends MongoRepository<ReviewPhoto, String> {
}
