package com.furkan.rota.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "application_events")
public class ApplicationEvent {
    public enum Kind { CREATED, SNAPSHOT, STATUS_CHANGED, NOTE }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name="application_id", nullable=false) public long applicationId;
    @Enumerated(EnumType.STRING) @Column(nullable=false, length=24) public Kind kind;
    @Enumerated(EnumType.STRING) @Column(name="from_status", length=24) public Application.Status fromStatus;
    @Enumerated(EnumType.STRING) @Column(name="to_status", length=24) public Application.Status toStatus;
    @Column(nullable=false, length=2000) public String body = "";
    @Column(name="created_at", nullable=false) public LocalDateTime createdAt;
}
