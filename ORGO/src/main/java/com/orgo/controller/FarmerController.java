package com.orgo.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Farmer;
import com.orgo.service.FarmerService;

@RestController
@RequestMapping("/api/farmers")
@CrossOrigin
public class FarmerController {

    @Autowired
    private FarmerService farmerService;

    // Create Farmer
    @PostMapping
    public ResponseEntity<Farmer> createFarmer(
            @RequestBody Farmer farmer) {

        Farmer savedFarmer = farmerService.saveFarmer(farmer);

        return ResponseEntity.ok(savedFarmer);
    }

    // Get All Farmers
    @GetMapping
    public ResponseEntity<List<Farmer>> getAllFarmers() {

        return ResponseEntity.ok(
                farmerService.getAllFarmers()
        );
    }

    // Get Farmer By ID
    @GetMapping("/{id}")
    public ResponseEntity<Farmer> getFarmer(
            @PathVariable Long id) {

        Farmer farmer = farmerService.getFarmerById(id);

        if (farmer != null) {
            return ResponseEntity.ok(farmer);
        }

        return ResponseEntity.notFound().build();
    }

    // Get Farmer By User ID
    @GetMapping("/user/{userId}")
    public ResponseEntity<Farmer> getFarmerByUserId(
            @PathVariable Long userId) {

        Farmer farmer =
                farmerService.getFarmerByUserId(userId);

        if (farmer != null) {
            return ResponseEntity.ok(farmer);
        }

        return ResponseEntity.notFound().build();
    }

    // Update Farmer
    @PutMapping("/{id}")
    public ResponseEntity<Farmer> updateFarmer(
            @PathVariable Long id,
            @RequestBody Farmer farmer) {

        Farmer updatedFarmer =
                farmerService.updateFarmer(id, farmer);

        if (updatedFarmer != null) {
            return ResponseEntity.ok(updatedFarmer);
        }

        return ResponseEntity.notFound().build();
    }

    // Approve Farmer
    @PutMapping("/{id}/approve")
    public ResponseEntity<Farmer> approveFarmer(
            @PathVariable Long id) {

        Farmer farmer =
                farmerService.approveFarmer(id);

        if (farmer != null) {
            return ResponseEntity.ok(farmer);
        }

        return ResponseEntity.notFound().build();
    }

    // Reject Farmer
    @PutMapping("/{id}/reject")
    public ResponseEntity<Farmer> rejectFarmer(
            @PathVariable Long id) {

        Farmer farmer =
                farmerService.rejectFarmer(id);

        if (farmer != null) {
            return ResponseEntity.ok(farmer);
        }

        return ResponseEntity.notFound().build();
    }

    // Block Farmer
    @PutMapping("/{id}/block")
    public ResponseEntity<Farmer> blockFarmer(
            @PathVariable Long id) {

        Farmer farmer =
                farmerService.blockFarmer(id);

        if (farmer != null) {
            return ResponseEntity.ok(farmer);
        }

        return ResponseEntity.notFound().build();
    }

    // Delete Farmer
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFarmer(
            @PathVariable Long id) {

        farmerService.deleteFarmer(id);

        return ResponseEntity.noContent().build();
    }
}