package com.vincent.oilmill.web;

import com.vincent.oilmill.model.MissedQuestion;
import com.vincent.oilmill.service.MissedQuestions;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * The shop assistant answers in the customer's browser, for free. Only the questions it could not
 * answer come here, for the mill to read.
 */
@RestController
public class AssistantController {
    public record Question(@NotBlank @Size(max = 500) String text) {}

    private final MissedQuestions missed;

    public AssistantController(MissedQuestions missed) {
        this.missed = missed;
    }

    @PostMapping("/api/assistant/missed")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void missed(@Valid @RequestBody Question q) {
        missed.add(q.text());
    }

    @GetMapping("/api/admin/assistant/missed")
    public List<MissedQuestion> list() {
        return missed.list();
    }

    @DeleteMapping("/api/admin/assistant/missed")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestParam String text) {
        missed.delete(text);
    }
}
