package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.Crop;
import com.orgo.repository.CropRepository;

@Service
public class AdminCropService {

    private final CropRepository cropRepository;

    public AdminCropService(CropRepository cropRepository) {
        this.cropRepository = cropRepository;
    }

    // Get all crops
    public List<Crop> getAllCrops() {
        return cropRepository.findAll();
    }

    // Get crop by ID
    public Crop getCropById(Long id) {
        return cropRepository.findById(id).orElse(null);
    }

    // Get crops by farm ID
    public List<Crop> getCropsByFarmId(Long farmId) {
        return cropRepository.findByFarmId(farmId);
    }

    // Update crop
    public Crop updateCrop(Long id, Crop crop) {

        Crop existingCrop =
                cropRepository.findById(id).orElse(null);

        if (existingCrop == null) {
            return null;
        }

        existingCrop.setCropName(crop.getCropName());
        existingCrop.setSowingDate(crop.getSowingDate());
        existingCrop.setArea(crop.getArea());
        existingCrop.setSoilType(crop.getSoilType());
        existingCrop.setWaterAvailability(crop.getWaterAvailability());
        existingCrop.setExpectedHarvest(crop.getExpectedHarvest());
        existingCrop.setStatus(crop.getStatus());
        existingCrop.setFarm(crop.getFarm());

        return cropRepository.save(existingCrop);
    }

    // Delete crop
    public boolean deleteCrop(Long id) {

        if (!cropRepository.existsById(id)) {
            return false;
        }

        cropRepository.deleteById(id);
        return true;
    }
}