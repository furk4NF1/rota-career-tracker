package com.furkan.rota.controller;

import com.furkan.rota.dto.PreparationInput;
import com.furkan.rota.service.InterviewPreparationService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/applications/{id}/preparation")
public class InterviewPreparationController {
    private final InterviewPreparationService service;
    public InterviewPreparationController(InterviewPreparationService service) { this.service=service; }
    @GetMapping public InterviewPreparationService.Workspace get(@PathVariable long id) { return service.get(id); }
    @PutMapping public InterviewPreparationService.Workspace save(@PathVariable long id,@Valid @RequestBody PreparationInput input) { return service.save(id,input); }
}
