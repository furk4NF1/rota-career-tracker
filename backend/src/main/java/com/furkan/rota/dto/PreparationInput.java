package com.furkan.rota.dto;

import com.furkan.rota.model.InterviewPreparation.Task;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Set;

public record PreparationInput(
    @NotNull @PositiveOrZero Long version,
    @NotNull @Size(max=5) Set<@NotNull Task> completedTasks,
    @NotNull @Size(max=12) List<@NotNull @Valid QuestionInput> questions,
    @NotNull @Size(max=3000) String askedQuestions,
    @NotNull @Size(max=3000) String wentWell,
    @NotNull @Size(max=3000) String toImprove
) {
    public record QuestionInput(@NotBlank @Size(max=300) String question, @NotNull @Size(max=2000) String answer) {}
}
