package com.orgo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.orgo.entity.Farmer;

public interface FarmerRepository extends JpaRepository<Farmer, Long> {

    Farmer findFirstByUserIdOrderByIdAsc(Long userId);

    boolean existsByUserId(Long userId);
}