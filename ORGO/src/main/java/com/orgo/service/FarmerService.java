package com.orgo.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.orgo.entity.Farmer;
import com.orgo.repository.FarmerRepository;

@Service
public class FarmerService {

    @Autowired
    private FarmerRepository farmerRepository;

    // Create Farmer
    public Farmer saveFarmer(Farmer farmer) {

        if (farmer.getUserId() == null) {
            throw new IllegalArgumentException(
                "User ID is required to create a Farmer profile."
            );
        }

        if (farmerRepository.existsByUserId(farmer.getUserId())) {
            return farmerRepository
                    .findFirstByUserIdOrderByIdAsc(farmer.getUserId());
        }

        if (farmer.getStatus() == null ||
                farmer.getStatus().isBlank()) {
            farmer.setStatus("PENDING");
        }

        return farmerRepository.save(farmer);
    }

    // Get All Farmers
    public List<Farmer> getAllFarmers() {
        return farmerRepository.findAll();
    }

    // Get Farmer By User ID
    public Farmer getFarmerByUserId(Long userId) {
        return farmerRepository
                .findFirstByUserIdOrderByIdAsc(userId);
    }

    // Get Farmer By ID
    public Farmer getFarmerById(Long id) {
        return farmerRepository.findById(id).orElse(null);
    }

    // Update Farmer
    public Farmer updateFarmer(Long id, Farmer farmer) {

        Farmer existingFarmer =
                farmerRepository.findById(id).orElse(null);

        if (existingFarmer == null) {
            return null;
        }

        existingFarmer.setUserId(farmer.getUserId());
        existingFarmer.setFullName(farmer.getFullName());
        existingFarmer.setPhone(farmer.getPhone());
        existingFarmer.setGender(farmer.getGender());
        existingFarmer.setFarmName(farmer.getFarmName());
        existingFarmer.setLocation(farmer.getLocation());
        existingFarmer.setArea(farmer.getArea());
        existingFarmer.setFarmingMethod(farmer.getFarmingMethod());

        existingFarmer.setOrganicVerified(
            farmer.getOrganicVerified()
        );

        return farmerRepository.save(existingFarmer);
    }

    // Approve Farmer
    public Farmer approveFarmer(Long id) {

        Farmer farmer =
                farmerRepository.findById(id).orElse(null);

        if (farmer == null) {
            return null;
        }

        farmer.setStatus("APPROVED");

        return farmerRepository.save(farmer);
    }

    // Reject Farmer
    public Farmer rejectFarmer(Long id) {

        Farmer farmer =
                farmerRepository.findById(id).orElse(null);

        if (farmer == null) {
            return null;
        }

        farmer.setStatus("REJECTED");

        return farmerRepository.save(farmer);
    }

    // Block Farmer
    public Farmer blockFarmer(Long id) {

        Farmer farmer =
                farmerRepository.findById(id).orElse(null);

        if (farmer == null) {
            return null;
        }

        farmer.setStatus("BLOCKED");

        return farmerRepository.save(farmer);
    }

    // Delete Farmer
    public void deleteFarmer(Long id) {
        farmerRepository.deleteById(id);
    }
}