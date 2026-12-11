
package com.orgo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.orgo.entity.Crop;

@Repository
public interface CropRepository extends JpaRepository<Crop, Long> {

    // Find crops by Farm ID
    List<Crop> findByFarmId(Long farmId);

    // Find crops belonging to a Farmer ID through Farm
    List<Crop> findByFarmFarmerId(Long farmerId);
}
