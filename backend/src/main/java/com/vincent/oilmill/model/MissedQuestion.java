package com.vincent.oilmill.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/** A question the shop assistant could not answer. The same question is counted, not repeated. Deleted after 30 days. */
@Document("missed_questions")
public class MissedQuestion {
    /** The question itself, tidied, with numbers and email addresses hidden. */
    @Id
    public String text;
    public int times;
    @Indexed(expireAfter = "30d")
    public Instant lastAsked;
}
