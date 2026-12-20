package com.vincent.oilmill.service;

import com.vincent.oilmill.model.MissedQuestion;
import com.vincent.oilmill.repo.MissedQuestionRepository;
import org.springframework.data.mongodb.core.MongoOperations;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

import static org.springframework.data.mongodb.core.query.Criteria.where;

/** What customers asked the shop assistant that it could not answer, so the mill knows what to add. */
@Service
public class MissedQuestions {
    /** Anyone can send these, so there is a limit on how many are kept: a flood cannot fill the database. */
    static final int MAX_AN_HOUR = 300;
    static final int MAX_KEPT = 2000;
    private static final int MAX_LETTERS = 200;

    private final MissedQuestionRepository repo;
    private final MongoOperations mongo;
    private final ShopOptionsService options;
    private long hour;
    private int thisHour;

    public MissedQuestions(MissedQuestionRepository repo, MongoOperations mongo, ShopOptionsService options) {
        this.repo = repo;
        this.mongo = mongo;
        this.options = options;
    }

    /** Never fails for the customer: anything not worth keeping is quietly dropped. */
    public void add(String question) {
        String text = tidy(question);
        if (text.isEmpty() || !allowedNow() || !options.get().assistant) return;
        if (mongo.estimatedCount(MissedQuestion.class) >= MAX_KEPT && !repo.existsById(text)) return;
        mongo.upsert(new Query(where("_id").is(text)),
                new Update().inc("times", 1).set("lastAsked", Instant.now()), MissedQuestion.class);
    }

    public List<MissedQuestion> list() {
        return repo.findTop200ByOrderByTimesDescLastAskedDesc();
    }

    public void delete(String text) {
        repo.deleteById(text);
    }

    /** Hides email addresses and any number of 4 or more digits (mobile, order, pincode), also when spaced out. */
    static String tidy(String question) {
        if (question == null) return "";
        String s = question.replaceAll("\\S+@\\S+", "•••")
                .replaceAll("\\p{Nd}(?:[\\s.()+-]*\\p{Nd}){3,}", "•••")
                .replaceAll("[\\s\\p{Cntrl}]+", " ").trim().toLowerCase(Locale.ROOT);
        return s.length() > MAX_LETTERS ? s.substring(0, MAX_LETTERS).trim() : s;
    }

    private synchronized boolean allowedNow() {
        long now = Instant.now().getEpochSecond() / 3600;
        if (now != hour) {
            hour = now;
            thisHour = 0;
        }
        return thisHour++ < MAX_AN_HOUR;
    }
}
