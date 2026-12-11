package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.orgo.entity.Farm;
import com.orgo.repository.CropRepository;
import com.orgo.repository.FarmRepository;

@Service
public class AdminFarmService {

    private final FarmRepository farmRepository;
    private final CropRepository cropRepository;

    public AdminFarmService(
            FarmRepository farmRepository,
            CropRepository cropRepository) {
        this.farmRepository = farmRepository;
        this.cropRepository = cropRepository;
    }

    // Get all farms
    public List<Farm> getAllFarms() {
        return farmRepository.findAll();
    }

    // Get farm by ID
    public Farm getFarmById(Long id) {
        return farmRepository.findById(id).orElse(null);
    }

    // Get farms by farmer ID
    public List<Farm> getFarmsByFarmerId(Long farmerId) {
        return farmRepository.findByFarmerId(farmerId);
    }

    // Update farm
    public Farm updateFarm(Long id, Farm farm) {

        Farm existingFarm =
                farmRepository.findById(id).orElse(null);

        if (existingFarm == null) {
            return null;
        }

        existingFarm.setFarmerId(farm.getFarmerId());
        existingFarm.setFarmName(farm.getFarmName());
        existingFarm.setLocation(farm.getLocation());
        existingFarm.setArea(farm.getArea());
        existingFarm.setLandUnit(farm.getLandUnit());
        existingFarm.setFarmingMethod(farm.getFarmingMethod());

        return farmRepository.save(existingFarm);
    }

    // Delete a farm and its dependent crop records atomically.
    // This avoids a foreign-key failure when crops reference the farm.
    @Transactional
    public boolean deleteFarm(Long id) {

        if (!farmRepository.existsById(id)) {
            return false;
        }

        cropRepository.deleteAll(cropRepository.findByFarmId(id));
        farmRepository.deleteById(id);
        return true;
    }
}
