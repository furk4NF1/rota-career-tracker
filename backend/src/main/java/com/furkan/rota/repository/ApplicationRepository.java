package com.furkan.rota.repository;

import com.furkan.rota.model.Application;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    List<Application> findAllByOrderByUpdatedAtDescIdDesc();
    void deleteByDemoTrue();
}
