package com.orgo.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Farm;
import com.orgo.entity.Farmer;
import com.orgo.entity.User;
import com.orgo.service.FarmService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/farms")
@CrossOrigin
public class FarmController {

    @Autowired
    private FarmService farmService;

    @Autowired
    private UserService userService;

    // Check whether the logged-in user is an Admin
    private boolean isAdmin(Authentication authentication) {
        return authentication != null
                && authentication.getAuthorities().stream()
                .anyMatch(authority ->
                        "ROLE_ADMIN".equals(
                                authority.getAuthority()));
    }

    // Get Farmer ID from the authenticated user's account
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

    // CREATE FARM
    @PostMapping
    public ResponseEntity<Farm> saveFarm(
            @RequestBody Farm farm,
            Authentication authentication) {

        if (isAdmin(authentication)) {
            return ResponseEntity.ok(
                    farmService.saveFarm(farm));
        }

        Long farmerId =
                getLoggedInFarmerId(authentication);

        if (farmerId == null) {
            return ResponseEntity.status(
                    HttpStatus.FORBIDDEN).build();
        }

        // Never trust a farmerId supplied by the browser.
        farm.setFarmerId(farmerId);

        return ResponseEntity.ok(
                farmService.saveFarm(farm));
    }

    // GET ALL FARMS
    // Admin gets all farms; Farmer gets only their own farms.
    @GetMapping
    public ResponseEntity<List<Farm>> getAllFarms(
            Authentication authentication) {

        if (isAdmin(authentication)) {
            return ResponseEntity.ok(
                    farmService.getAllFarms());
        }

        Long farmerId =
                getLoggedInFarmerId(authentication);

        if (farmerId == null) {
            return ResponseEntity.status(
                    HttpStatus.FORBIDDEN).build();
        }

        return ResponseEntity.ok(
                farmService.getFarmsByFarmerId(farmerId));
    }

    // GET FARMS BY FARMER ID
    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<List<Farm>> getFarmsByFarmer(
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
                farmService.getFarmsByFarmerId(farmerId));
    }

    // GET FARM BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Farm> getFarmById(
            @PathVariable Long id,
            Authentication authentication) {

        Farm farm = farmService.getFarmById(id);

        if (farm == null) {
            return ResponseEntity.notFound().build();
        }

        if (!isAdmin(authentication)) {

            Long farmerId =
                    getLoggedInFarmerId(authentication);

            if (farmerId == null
                    || !farmerId.equals(farm.getFarmerId())) {
                return ResponseEntity.status(
                        HttpStatus.FORBIDDEN).build();
            }
        }

        return ResponseEntity.ok(farm);
    }

    // UPDATE FARM
    @PutMapping("/{id}")
    public ResponseEntity<Farm> updateFarm(
            @PathVariable Long id,
            @RequestBody Farm farm,
            Authentication authentication) {

        Farm existingFarm =
                farmService.getFarmById(id);

        if (existingFarm == null) {
            return ResponseEntity.notFound().build();
        }

        boolean admin = isAdmin(authentication);

        if (!admin) {

            Long farmerId =
                    getLoggedInFarmerId(authentication);

            if (farmerId == null
                    || !farmerId.equals(
                            existingFarm.getFarmerId())) {
                return ResponseEntity.status(
                        HttpStatus.FORBIDDEN).build();
            }
        }

        // Update farm information.
        existingFarm.setFarmName(farm.getFarmName());
        existingFarm.setLocation(farm.getLocation());
        existingFarm.setArea(farm.getArea());
        existingFarm.setLandUnit(farm.getLandUnit());
        existingFarm.setFarmingMethod(
                farm.getFarmingMethod());

        // Only Admin can reassign a farm to another Farmer.
        if (admin && farm.getFarmerId() != null) {
            existingFarm.setFarmerId(farm.getFarmerId());
        }

        return ResponseEntity.ok(
                farmService.saveFarm(existingFarm));
    }

    // DELETE FARM
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFarm(
            @PathVariable Long id,
            Authentication authentication) {

        Farm existingFarm =
                farmService.getFarmById(id);

        if (existingFarm == null) {
            return ResponseEntity.notFound().build();
        }

        if (!isAdmin(authentication)) {

            Long farmerId =
                    getLoggedInFarmerId(authentication);

            if (farmerId == null
                    || !farmerId.equals(
                            existingFarm.getFarmerId())) {
                return ResponseEntity.status(
                        HttpStatus.FORBIDDEN).build();
            }
        }

        farmService.deleteFarm(id);

        return ResponseEntity.noContent().build();
    }
}