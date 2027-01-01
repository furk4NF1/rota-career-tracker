package com.furkan.rota.model;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name="interview_preparations")
public class InterviewPreparation {
    public enum Task { COMPANY, ROLE, PORTFOLIO, INTRODUCTION, QUESTIONS }
    @Id @Column(name="application_id") public Long applicationId;

    @ElementCollection
    @CollectionTable(name="preparation_tasks",joinColumns=@JoinColumn(name="application_id"))
    @Enumerated(EnumType.STRING) @Column(name="task",nullable=false,length=24)
    public Set<Task> completedTasks = new HashSet<>();

    @Embeddable
    public static class Question {
        @Column(nullable=false,length=300) public String question;
        @Column(nullable=false,length=2000) public String answer;
        public Question() {}
        public Question(String question, String answer) { this.question=question; this.answer=answer; }
    }
    @ElementCollection
    @CollectionTable(name="preparation_questions",joinColumns=@JoinColumn(name="application_id"))
    @OrderColumn(name="question_index")
    public List<Question> questions = new ArrayList<>();
    @Column(name="asked_questions",nullable=false,length=3000) public String askedQuestions = "";
    @Column(name="went_well",nullable=false,length=3000) public String wentWell = "";
    @Column(name="to_improve",nullable=false,length=3000) public String toImprove = "";
}
