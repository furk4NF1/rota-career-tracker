package com.furkan.rota.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "applications")
public class Application {
    public enum Status { SAVED, APPLIED, INTERVIEW, OFFER, REJECTED }
    public enum JobType { INTERNSHIP, FULL_TIME, PART_TIME }
    public enum WorkMode { REMOTE, HYBRID, OFFICE }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable=false, length=100) public String company;
    @Column(nullable=false, length=120) public String position;
    @Enumerated(EnumType.STRING) @Column(name="job_type", nullable=false, length=24) public JobType jobType;
    @Enumerated(EnumType.STRING) @Column(name="work_mode", nullable=false, length=24) public WorkMode workMode;
    @Column(nullable=false, length=100) public String location;
    @Enumerated(EnumType.STRING) @Column(nullable=false, length=24) public Status status;
    @Column(name="applied_on", nullable=false) public LocalDate appliedOn;
    @Column(name="interview_at") public LocalDateTime interviewAt;
    @Column(name="follow_up_on") public LocalDate followUpOn;
    @Column(name="follow_up_note", nullable=false, length=240) public String followUpNote = "";
    @Column(name="follow_up_done", nullable=false) public boolean followUpDone;
    @Column(nullable=false, length=1000) public String link;
    @Column(nullable=false, length=4000) public String notes;
    @Column(nullable=false) public boolean demo;
    @Column(name="created_at", nullable=false) public LocalDateTime createdAt;
    @Column(name="updated_at", nullable=false) public LocalDateTime updatedAt;
    @Version public long version;
}
