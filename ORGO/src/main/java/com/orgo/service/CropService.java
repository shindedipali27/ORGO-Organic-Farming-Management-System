package com.orgo.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.orgo.entity.Crop;
import com.orgo.entity.Farm;
import com.orgo.repository.CropRepository;
import com.orgo.repository.FarmRepository;

@Service
public class CropService {

    private final CropRepository cropRepository;
    private final FarmRepository farmRepository;

    public CropService(
            CropRepository cropRepository,
            FarmRepository farmRepository) {

        this.cropRepository = cropRepository;
        this.farmRepository = farmRepository;
    }

    // Check whether a crop belongs to a farmer
    public boolean isOwnedByFarmer(
            Crop crop, Long farmerId) {

        return crop != null
                && crop.getFarm() != null
                && crop.getFarm().getFarmerId() != null
                && crop.getFarm().getFarmerId()
                        .equals(farmerId);
    }

    // Resolve the farm from the database and validate ownership
    private Farm resolveFarm(
            Crop crop, Long farmerId) {

        if (crop == null
                || crop.getFarm() == null
                || crop.getFarm().getId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid farm is required for this crop.");
        }

        Long farmId = crop.getFarm().getId();

        Farm farm = farmRepository.findById(farmId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "The selected farm was not found."));

        // If farmerId is supplied, enforce farm ownership.
        // Admin/system calls can pass null.
        if (farmerId != null
                && !farmerId.equals(farm.getFarmerId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot manage crops on another farmer's farm.");
        }

        return farm;
    }

    // CREATE CROP
    // farmerId is null only for trusted Admin/system calls.
    @Transactional
    public Crop addCrop(Crop crop, Long farmerId) {

        Farm farm = resolveFarm(crop, farmerId);

        // Use the actual farm entity loaded from the database.
        crop.setFarm(farm);

        return cropRepository.save(crop);
    }

    // Keep the existing method signature for compatibility.
    public Crop addCrop(Crop crop) {
        return addCrop(crop, null);
    }

    // GET ALL CROPS
    public List<Crop> getAllCrops() {
        return cropRepository.findAll();
    }

    // GET CROP BY ID
    public Crop getCropById(Long id) {
        return cropRepository.findById(id).orElse(null);
    }

    // GET CROPS BY FARMER ID
    public List<Crop> getCropsByFarmer(Long farmerId) {
        return cropRepository.findByFarmFarmerId(farmerId);
    }

    // UPDATE CROP
    @Transactional
    public Crop updateCrop(
            Long id, Crop crop, Long farmerId) {

        Crop existingCrop =
                cropRepository.findById(id).orElse(null);

        if (existingCrop == null) {
            return null;
        }

        // Farmer can update only their own crop.
        if (farmerId != null
                && !isOwnedByFarmer(existingCrop, farmerId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot update another farmer's crop.");
        }

        existingCrop.setCropName(crop.getCropName());
        existingCrop.setSowingDate(crop.getSowingDate());
        existingCrop.setArea(crop.getArea());
        existingCrop.setSoilType(crop.getSoilType());
        existingCrop.setWaterAvailability(
                crop.getWaterAvailability());
        existingCrop.setExpectedHarvest(
                crop.getExpectedHarvest());
        existingCrop.setStatus(crop.getStatus());

        // Change farm only when a farm is included in the request.
        if (crop.getFarm() != null
                && crop.getFarm().getId() != null) {

            Farm farm = resolveFarm(crop, farmerId);
            existingCrop.setFarm(farm);
        }

        return cropRepository.save(existingCrop);
    }

    // Keep the existing method signature for compatibility.
    public Crop updateCrop(Long id, Crop crop) {
        return updateCrop(id, crop, null);
    }

    // DELETE CROP
    @Transactional
    public boolean deleteCrop(Long id, Long farmerId) {

        Crop existingCrop =
                cropRepository.findById(id).orElse(null);

        if (existingCrop == null) {
            return false;
        }

        // Farmer can delete only their own crop.
        if (farmerId != null
                && !isOwnedByFarmer(existingCrop, farmerId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot delete another farmer's crop.");
        }

        cropRepository.delete(existingCrop);

        return true;
    }

    // Keep the existing method signature for compatibility.
    public boolean deleteCrop(Long id) {
        return deleteCrop(id, null);
    }
}