package com.furkan.rota.service;

import com.furkan.rota.dto.PreparationInput;
import com.furkan.rota.model.Application;
import com.furkan.rota.model.InterviewPreparation;
import com.furkan.rota.repository.ApplicationRepository;
import com.furkan.rota.repository.InterviewPreparationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
@Transactional
public class InterviewPreparationService {
    private final ApplicationRepository applications;
    private final InterviewPreparationRepository preparations;
    public InterviewPreparationService(ApplicationRepository applications, InterviewPreparationRepository preparations) {
        this.applications=applications; this.preparations=preparations;
    }
    public record Workspace(Application application, PreparationInput preparation) {}
    @Transactional(readOnly=true)
    public Workspace get(long id) {
        Application app=find(id);
        return view(app,preparations.findById(id).orElseGet(InterviewPreparation::new));
    }
    public Workspace save(long id, PreparationInput input) {
        Application app=find(id);
        if (input.version()==null || input.version()!=app.version)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Başvuru başka bir pencerede değişti. Yazdıkların burada duruyor; güncel kaydı yüklemeden önce notlarını kopyalayabilirsin.");
        // Flush the application version first: concurrent preparation writes must not overwrite one another.
        app.updatedAt=LocalDateTime.now();
        applications.saveAndFlush(app);
        InterviewPreparation prep=preparations.findById(id).orElseGet(InterviewPreparation::new);
        prep.applicationId=id;
        prep.completedTasks.clear(); prep.completedTasks.addAll(input.completedTasks());
        prep.questions.clear();
        for (var q:input.questions()) prep.questions.add(new InterviewPreparation.Question(q.question().strip(),q.answer().strip()));
        prep.askedQuestions=input.askedQuestions().strip();
        prep.wentWell=input.wentWell().strip();
        prep.toImprove=input.toImprove().strip();
        prep=preparations.saveAndFlush(prep);
        return view(app,prep);
    }
    private Application find(long id) {
        return applications.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Başvuru bulunamadı."));
    }
    private Workspace view(Application app, InterviewPreparation prep) {
        List<PreparationInput.QuestionInput> questions=prep.questions.stream()
            .map(q->new PreparationInput.QuestionInput(q.question,q.answer)).toList();
        return new Workspace(app,new PreparationInput(app.version,Set.copyOf(prep.completedTasks),questions,prep.askedQuestions,prep.wentWell,prep.toImprove));
    }
}
