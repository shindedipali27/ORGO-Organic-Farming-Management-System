package com.orgo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.orgo.entity.CropRecommendation;

@Repository
public interface CropRecommendationRepository extends JpaRepository<CropRecommendation, Long> {
    List<CropRecommendation> findByFarmerUserIdOrderByIdDesc(Long farmerUserId);
    Optional<CropRecommendation> findByIdAndFarmerUserId(Long id, Long farmerUserId);
    boolean existsByIdAndFarmerUserId(Long id, Long farmerUserId);
    void deleteByIdAndFarmerUserId(Long id, Long farmerUserId);
}
