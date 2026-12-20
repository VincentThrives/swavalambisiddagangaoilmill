package com.vincent.oilmill.repo;

import com.vincent.oilmill.model.MissedQuestion;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface MissedQuestionRepository extends MongoRepository<MissedQuestion, String> {
    List<MissedQuestion> findTop200ByOrderByTimesDescLastAskedDesc();
}
