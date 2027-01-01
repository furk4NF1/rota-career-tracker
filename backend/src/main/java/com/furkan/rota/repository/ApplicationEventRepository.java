package com.furkan.rota.repository;

import com.furkan.rota.model.ApplicationEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ApplicationEventRepository extends JpaRepository<ApplicationEvent, Long> {
    List<ApplicationEvent> findByApplicationIdOrderByCreatedAtDescIdDesc(long applicationId);
    Optional<ApplicationEvent> findByIdAndApplicationId(long id, long applicationId);
}
