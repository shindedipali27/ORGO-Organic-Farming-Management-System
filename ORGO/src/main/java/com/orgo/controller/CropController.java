package com.orgo.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Crop;
import com.orgo.entity.Farmer;
import com.orgo.entity.User;
import com.orgo.service.CropService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/crops")
@CrossOrigin(origins = "*")
public class CropController {

    @Autowired
    private CropService cropService;

    @Autowired
    private UserService userService;

    // Check whether the logged-in user is Admin
    private boolean isAdmin(Authentication authentication) {
        return authentication != null
                && authentication.getAuthorities().stream()
                .anyMatch(authority ->
                        "ROLE_ADMIN".equals(
                                authority.getAuthority()));
    }

    // Get Farmer ID from the logged-in account
    private Long getLoggedInFarmerId(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            return null;
        }

        String username = authentication.getName();

        User user = userService.findByUsername(username);

        if (user == null) {
            user = userService.findByEmail(username);
        }

        if (user == null) {
            return null;
        }

        Farmer farmer =
                userService.getFarmerProfile(user.getId());

        return farmer != null ? farmer.getId() : null;
    }

    // GET ALL CROPS
    // Admin gets all crops.
    // Farmer gets only crops belonging to their farms.
    @GetMapping
    public ResponseEntity<List<Crop>> getAllCrops(
            Authentication authentication) {

        if (isAdmin(authentication)) {
            return ResponseEntity.ok(
                    cropService.getAllCrops());
        }

        Long farmerId =
                getLoggedInFarmerId(authentication);

        if (farmerId == null) {
            return ResponseEntity.status(
                    HttpStatus.FORBIDDEN).build();
        }

        return ResponseEntity.ok(
                cropService.getCropsByFarmer(farmerId));
    }

    // GET CROP BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Crop> getCropById(
            @PathVariable Long id,
            Authentication authentication) {

        Crop crop = cropService.getCropById(id);

        if (crop == null) {
            return ResponseEntity.notFound().build();
        }

        if (!isAdmin(authentication)) {

            Long farmerId =
                    getLoggedInFarmerId(authentication);

            if (farmerId == null
                    || !cropService.isOwnedByFarmer(
                            crop, farmerId)) {

                return ResponseEntity.status(
                        HttpStatus.FORBIDDEN).build();
            }
        }

        return ResponseEntity.ok(crop);
    }

    // GET CROPS BY FARMER ID
    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<List<Crop>> getCropsByFarmer(
            @PathVariable Long farmerId,
            Authentication authentication) {

        if (!isAdmin(authentication)) {

            Long loggedInFarmerId =
                    getLoggedInFarmerId(authentication);

            if (loggedInFarmerId == null
                    || !loggedInFarmerId.equals(farmerId)) {

                return ResponseEntity.status(
                        HttpStatus.FORBIDDEN).build();
            }
        }

        return ResponseEntity.ok(
                cropService.getCropsByFarmer(farmerId));
    }

    // ADD CROP
    @PostMapping
    public ResponseEntity<Crop> addCrop(
            @RequestBody Crop crop,
            Authentication authentication) {

        Long farmerId = null;

        if (!isAdmin(authentication)) {

            farmerId =
                    getLoggedInFarmerId(authentication);

            if (farmerId == null) {
                return ResponseEntity.status(
                        HttpStatus.FORBIDDEN).build();
            }
        }

        // Service validates the farm and its ownership.
        Crop savedCrop =
                cropService.addCrop(crop, farmerId);

        return ResponseEntity.status(
                HttpStatus.CREATED).body(savedCrop);
    }

    // UPDATE CROP
    @PutMapping("/{id}")
    public ResponseEntity<Crop> updateCrop(
            @PathVariable Long id,
            @RequestBody Crop crop,
            Authentication authentication) {

        Long farmerId = null;

        if (!isAdmin(authentication)) {

            farmerId =
                    getLoggedInFarmerId(authentication);

            if (farmerId == null) {
                return ResponseEntity.status(
                        HttpStatus.FORBIDDEN).build();
            }
        }

        Crop updatedCrop =
                cropService.updateCrop(id, crop, farmerId);

        if (updatedCrop == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(updatedCrop);
    }

    // DELETE CROP
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCrop(
            @PathVariable Long id,
            Authentication authentication) {

        Long farmerId = null;

        if (!isAdmin(authentication)) {

            farmerId =
                    getLoggedInFarmerId(authentication);

            if (farmerId == null) {
                return ResponseEntity.status(
                        HttpStatus.FORBIDDEN).build();
            }
        }

        boolean deleted =
                cropService.deleteCrop(id, farmerId);

        if (!deleted) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.noContent().build();
    }
}