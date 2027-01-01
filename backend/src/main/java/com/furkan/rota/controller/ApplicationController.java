package com.furkan.rota.controller;

import com.furkan.rota.dto.ApplicationInput;
import com.furkan.rota.model.Application;
import com.furkan.rota.service.ApplicationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApplicationController {
    private final ApplicationService service;
    public ApplicationController(ApplicationService service) { this.service=service; }
    @GetMapping("/health") public Map<String,String> health() { return Map.of("service","rota-career-tracker","status","ok"); }
    @GetMapping("/applications") public List<Application> list() { return service.list(); }
    @GetMapping("/applications/{id}") public ApplicationService.Detail detail(@PathVariable long id) { return service.detail(id); }
    public record NoteInput(@NotBlank @Size(max=2000) String body, @NotNull @PositiveOrZero Long version) {}
    @PostMapping("/applications/{id}/notes") @ResponseStatus(HttpStatus.CREATED)
    public ApplicationService.Detail note(@PathVariable long id, @Valid @RequestBody NoteInput input) { return service.addNote(id,input.body(),input.version()); }
    @DeleteMapping("/applications/{id}/notes/{noteId}")
    public ApplicationService.Detail deleteNote(@PathVariable long id, @PathVariable long noteId, @RequestParam long version) { return service.deleteNote(id,noteId,version); }
    @PostMapping("/applications") @ResponseStatus(HttpStatus.CREATED)
    public Application create(@Valid @RequestBody ApplicationInput input) { return service.create(input); }
    @PutMapping("/applications/{id}") public Application update(@PathVariable long id, @Valid @RequestBody ApplicationInput input) { return service.update(id,input); }
    public record StatusInput(@NotNull Application.Status status, @NotNull @PositiveOrZero Long version) {}
    @PatchMapping("/applications/{id}/status") public Application status(@PathVariable long id, @Valid @RequestBody StatusInput input) { return service.changeStatus(id,input.status(),input.version()); }
    public record FollowUpInput(@NotNull Boolean completed, @NotNull @PositiveOrZero Long version) {}
    @PatchMapping("/applications/{id}/follow-up") public Application followUp(@PathVariable long id, @Valid @RequestBody FollowUpInput input) { return service.completeFollowUp(id,input.completed(),input.version()); }
    @DeleteMapping("/applications/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id, @RequestParam long version) { service.delete(id,version); }
    @PostMapping("/examples") public List<Application> examples() { return service.addExamples(); }
    @DeleteMapping("/examples") @ResponseStatus(HttpStatus.NO_CONTENT) public void clearExamples() { service.clearExamples(); }
}
