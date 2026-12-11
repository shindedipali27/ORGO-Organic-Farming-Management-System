package com.orgo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Crop;
import com.orgo.service.AdminCropService;

@RestController
@RequestMapping("/api/admin/crops")
@CrossOrigin
public class AdminCropController {

    private final AdminCropService adminCropService;

    public AdminCropController(AdminCropService adminCropService) {
        this.adminCropService = adminCropService;
    }

    // Get all crops
    @GetMapping
    public ResponseEntity<List<Crop>> getAllCrops() {
        return ResponseEntity.ok(
                adminCropService.getAllCrops()
        );
    }

    // Get crop by ID
    @GetMapping("/{id}")
    public ResponseEntity<Crop> getCropById(
            @PathVariable Long id) {

        Crop crop =
                adminCropService.getCropById(id);

        if (crop == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(crop);
    }

    // Get crops by farm ID
    @GetMapping("/farm/{farmId}")
    public ResponseEntity<List<Crop>> getCropsByFarmId(
            @PathVariable Long farmId) {

        return ResponseEntity.ok(
                adminCropService.getCropsByFarmId(farmId)
        );
    }

    // Update crop
    @PutMapping("/{id}")
    public ResponseEntity<Crop> updateCrop(
            @PathVariable Long id,
            @RequestBody Crop crop) {

        Crop updatedCrop =
                adminCropService.updateCrop(id, crop);

        if (updatedCrop == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(updatedCrop);
    }

    // Delete crop
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCrop(
            @PathVariable Long id) {

        boolean deleted =
                adminCropService.deleteCrop(id);

        if (!deleted) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.noContent().build();
    }
}