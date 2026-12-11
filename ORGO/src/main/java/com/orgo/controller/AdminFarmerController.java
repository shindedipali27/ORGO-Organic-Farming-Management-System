package com.orgo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Farmer;
import com.orgo.service.AdminFarmerService;

@RestController
@RequestMapping("/api/admin/farmers")
@CrossOrigin
public class AdminFarmerController {

    private final AdminFarmerService adminFarmerService;

    public AdminFarmerController(AdminFarmerService adminFarmerService) {
        this.adminFarmerService = adminFarmerService;
    }

    // Get all farmers
    @GetMapping
    public ResponseEntity<List<Farmer>> getAllFarmers() {
        return ResponseEntity.ok(
                adminFarmerService.getAllFarmers()
        );
    }

    // Get farmer by ID
    @GetMapping("/{id}")
    public ResponseEntity<Farmer> getFarmerById(
            @PathVariable Long id) {

        Farmer farmer =
                adminFarmerService.getFarmerById(id);

        if (farmer == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(farmer);
    }

    // Approve farmer
    @PutMapping("/{id}/approve")
    public ResponseEntity<Farmer> approveFarmer(
            @PathVariable Long id) {

        Farmer farmer =
                adminFarmerService.approveFarmer(id);

        if (farmer == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(farmer);
    }

    // Reject farmer
    @PutMapping("/{id}/reject")
    public ResponseEntity<Farmer> rejectFarmer(
            @PathVariable Long id) {

        Farmer farmer =
                adminFarmerService.rejectFarmer(id);

        if (farmer == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(farmer);
    }

    // Block farmer
    @PutMapping("/{id}/block")
    public ResponseEntity<Farmer> blockFarmer(
            @PathVariable Long id) {

        Farmer farmer =
                adminFarmerService.blockFarmer(id);

        if (farmer == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(farmer);
    }

    // Delete farmer
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteFarmer(
            @PathVariable Long id) {

        try {
            boolean deleted = adminFarmerService.deleteFarmer(id);

            if (!deleted) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.noContent().build();
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(409)
                    .body(Map.of("message", ex.getMessage()));
        }
    }
}