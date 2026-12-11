package com.orgo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Farm;
import com.orgo.service.AdminFarmService;

@RestController
@RequestMapping("/api/admin/farms")
@CrossOrigin
public class AdminFarmController {

    private final AdminFarmService adminFarmService;

    public AdminFarmController(AdminFarmService adminFarmService) {
        this.adminFarmService = adminFarmService;
    }

    // Get all farms
    @GetMapping
    public ResponseEntity<List<Farm>> getAllFarms() {
        return ResponseEntity.ok(
                adminFarmService.getAllFarms()
        );
    }

    // Get farm by ID
    @GetMapping("/{id}")
    public ResponseEntity<Farm> getFarmById(
            @PathVariable Long id) {

        Farm farm =
                adminFarmService.getFarmById(id);

        if (farm == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(farm);
    }

    // Get farms by farmer ID
    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<List<Farm>> getFarmsByFarmerId(
            @PathVariable Long farmerId) {

        return ResponseEntity.ok(
                adminFarmService.getFarmsByFarmerId(farmerId)
        );
    }

    // Update farm
    @PutMapping("/{id}")
    public ResponseEntity<Farm> updateFarm(
            @PathVariable Long id,
            @RequestBody Farm farm) {

        Farm updatedFarm =
                adminFarmService.updateFarm(id, farm);

        if (updatedFarm == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(updatedFarm);
    }

    // Delete farm
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFarm(
            @PathVariable Long id) {

        boolean deleted =
                adminFarmService.deleteFarm(id);

        if (!deleted) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.noContent().build();
    }
}