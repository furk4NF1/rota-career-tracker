package com.furkan.rota.service;

import com.furkan.rota.dto.ApplicationInput;
import com.furkan.rota.model.Application;
import com.furkan.rota.model.Application.*;
import com.furkan.rota.repository.ApplicationRepository;
import com.furkan.rota.repository.ApplicationEventRepository;
import com.furkan.rota.model.ApplicationEvent;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class ApplicationService {
    private final ApplicationRepository repository;
    private final ApplicationEventRepository events;
    public ApplicationService(ApplicationRepository repository, ApplicationEventRepository events) {
        this.repository = repository;
        this.events = events;
    }
    @Transactional(readOnly=true)
    public List<Application> list() { return repository.findAllByOrderByUpdatedAtDescIdDesc(); }

    public Application create(ApplicationInput input) {
        Application app = new Application();
        app.createdAt = LocalDateTime.now();
        apply(app, input);
        repository.saveAndFlush(app);
        recordEvent(app, ApplicationEvent.Kind.CREATED, null, app.status, "");
        return app;
    }

    public Application update(long id, ApplicationInput input) {
        Application app = find(id);
        checkVersion(app, input.version());
        Status previous = app.status;
        apply(app, input);
        repository.saveAndFlush(app);
        if (previous != app.status) recordEvent(app, ApplicationEvent.Kind.STATUS_CHANGED, previous, app.status, "");
        return app;
    }

    public Application changeStatus(long id, Status status, Long version) {
        Application app = find(id);
        checkVersion(app, version);
        if (app.status == status) return app;
        Status previous = app.status;
        app.status = status;
        app.updatedAt = LocalDateTime.now();
        repository.saveAndFlush(app);
        recordEvent(app, ApplicationEvent.Kind.STATUS_CHANGED, previous, status, "");
        return app;
    }

    public record Detail(Application application, List<ApplicationEvent> events) {}

    @Transactional(readOnly=true)
    public Detail detail(long id) {
        return new Detail(find(id), events.findByApplicationIdOrderByCreatedAtDescIdDesc(id));
    }

    public Detail addNote(long id, String body, Long version) {
        Application app = find(id);
        checkVersion(app, version);
        app.updatedAt = LocalDateTime.now();
        repository.saveAndFlush(app);
        recordEvent(app, ApplicationEvent.Kind.NOTE, null, null, body.strip());
        return detail(id);
    }

    public Detail deleteNote(long id, long noteId, long version) {
        Application app = find(id);
        checkVersion(app, version);
        ApplicationEvent event = events.findByIdAndApplicationId(noteId, id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not bulunamadı."));
        if (event.kind != ApplicationEvent.Kind.NOTE)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Otomatik süreç kayıtları silinemez.");
        app.updatedAt = LocalDateTime.now();
        repository.saveAndFlush(app);
        events.delete(event);
        events.flush();
        return detail(id);
    }

    private void recordEvent(Application app, ApplicationEvent.Kind kind, Status from, Status to, String body) {
        ApplicationEvent event = new ApplicationEvent();
        event.applicationId = app.id;
        event.kind = kind;
        event.fromStatus = from;
        event.toStatus = to;
        event.body = body;
        event.createdAt = LocalDateTime.now();
        events.saveAndFlush(event);
    }

    public Application completeFollowUp(long id, boolean completed, Long version) {
        Application app = find(id);
        checkVersion(app, version);
        if (app.followUpOn == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Önce bir takip tarihi belirle.");
        app.followUpDone = completed;
        app.updatedAt = LocalDateTime.now();
        return repository.saveAndFlush(app);
    }

    public void delete(long id, long version) {
        Application app = find(id);
        checkVersion(app, version);
        repository.delete(app);
        repository.flush();
    }

    private Application find(long id) {
        return repository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Başvuru bulunamadı."));
    }
    private void checkVersion(Application app, Long version) {
        if (version == null || app.version != version)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bu kayıt başka bir pencerede değişti. Listeyi yenileyip tekrar dene.");
    }
    private void apply(Application app, ApplicationInput input) {
        String link = input.link().trim();
        if (!link.isEmpty()) {
            try {
                URI uri = URI.create(link);
                if (!("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme())) || uri.getHost() == null || uri.getUserInfo() != null)
                    throw new IllegalArgumentException();
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "İlan bağlantısı geçerli bir http veya https adresi olmalı.");
            }
        }
        if (input.appliedOn().isAfter(LocalDate.now()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kayıt / başvuru tarihi gelecekte olamaz.");
        String followUpNote = input.followUpNote() == null ? "" : input.followUpNote().trim();
        if (input.followUpOn() == null && (!followUpNote.isEmpty() || Boolean.TRUE.equals(input.followUpDone())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Takip adımı için bir tarih belirle.");
        app.followUpOn = input.followUpOn();
        app.followUpNote = followUpNote;
        app.followUpDone = Boolean.TRUE.equals(input.followUpDone());
        app.company=input.company().trim(); app.position=input.position().trim();
        app.jobType=input.jobType(); app.workMode=input.workMode(); app.location=input.location().trim();
        app.status=input.status(); app.appliedOn=input.appliedOn(); app.interviewAt=input.interviewAt();
        app.link=link; app.notes=input.notes().trim(); app.updatedAt=LocalDateTime.now();
    }

    public List<Application> addExamples() {
        if (repository.count() != 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Örnekler yalnızca liste boşken eklenebilir.");
        example("Nova Studio", "Frontend Geliştirici Stajyeri", JobType.INTERNSHIP, WorkMode.HYBRID, "İzmir", Status.INTERVIEW, 5, 1, "Portfolyonu ve React projenin kısa bir demosunu hazırla.");
        example("Atlas Teknoloji", "Junior Java Developer", JobType.FULL_TIME, WorkMode.REMOTE, "Türkiye", Status.APPLIED, 3, null, "Spring Boot, REST API ve SQL üzerine çalış.");
        example("Orbit Labs", "Yazılım Geliştirme Stajı", JobType.INTERNSHIP, WorkMode.REMOTE, "İstanbul", Status.SAVED, 0, null, "İlanı incele, özgeçmişini pozisyona göre düzenle.");
        example("Piksel Dijital", "React Developer", JobType.PART_TIME, WorkMode.HYBRID, "Manisa", Status.INTERVIEW, 7, 3, "Teknik görüşme: bileşen tasarımı ve state yönetimi.");
        example("Kuzey Yazılım", "Backend Geliştirici Stajyeri", JobType.INTERNSHIP, WorkMode.OFFICE, "İzmir", Status.OFFER, 12, null, "Teklifin koşullarını değerlendir ve sorularını not al.");
        example("Mavi Sistem", "Junior Software Developer", JobType.FULL_TIME, WorkMode.HYBRID, "Ankara", Status.REJECTED, 16, null, "Geri bildirim iste; öğrendiklerini sonraki başvuruna taşı.");
        return list();
    }
    private void example(String company, String position, JobType type, WorkMode mode, String location, Status status, int daysAgo, Integer interviewDays, String notes) {
        Application app=create(new ApplicationInput(company,position,type,mode,location,status,LocalDate.now().minusDays(daysAgo),interviewDays==null?null:LocalDate.now().plusDays(interviewDays).atTime(14,30),"",notes,null,null,"",false));
        app.demo=true;
        repository.save(app);
    }
    public void clearExamples() { repository.deleteByDemoTrue(); }
}
