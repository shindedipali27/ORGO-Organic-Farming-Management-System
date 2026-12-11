package com.orgo.repository;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.orgo.entity.FarmerDailyChecklist;

public interface FarmerDailyChecklistRepository
        extends JpaRepository<FarmerDailyChecklist, Long> {

    Optional<FarmerDailyChecklist> findByFarmerIdAndChecklistDate(
            Long farmerId, LocalDate checklistDate);
}
