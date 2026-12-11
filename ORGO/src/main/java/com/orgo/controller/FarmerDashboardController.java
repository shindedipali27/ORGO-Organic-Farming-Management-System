package com.orgo.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.orgo.entity.Farmer;
import com.orgo.entity.User;
import com.orgo.repository.FarmerRepository;
import com.orgo.service.FarmerDashboardService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/farmer/dashboard")
@CrossOrigin
public class FarmerDashboardController {

    private final FarmerDashboardService farmerDashboardService;
    private final UserService userService;
    private final FarmerRepository farmerRepository;

    public FarmerDashboardController(FarmerDashboardService farmerDashboardService,
            UserService userService, FarmerRepository farmerRepository) {
        this.farmerDashboardService = farmerDashboardService;
        this.userService = userService;
        this.farmerRepository = farmerRepository;
    }

    @GetMapping("/{farmerId}/summary")
    public ResponseEntity<?> getDashboardSummary(@PathVariable Long farmerId,
            Authentication authentication) {
        Farmer farmer = authenticatedFarmer(authentication);
        if (farmer == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Farmer account required.");
        if (!farmer.getId().equals(farmerId)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You can view only your own dashboard.");
        return ResponseEntity.ok(farmerDashboardService.getDashboardSummary(farmer.getId()));
    }

    @GetMapping("/{farmerId}/sales")
    public ResponseEntity<?> getSales(@PathVariable Long farmerId,
            @RequestParam(defaultValue = "week") String range,
            Authentication authentication) {
        Farmer farmer = authenticatedFarmer(authentication);
        if (farmer == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Farmer account required.");
        if (!farmer.getId().equals(farmerId)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You can view only your own sales.");
        if (!range.equalsIgnoreCase("week") && !range.equalsIgnoreCase("month") && !range.equalsIgnoreCase("year")) {
            return ResponseEntity.badRequest().body("Unsupported sales range.");
        }
        return ResponseEntity.ok(farmerDashboardService.getSalesSeries(farmer.getId(), range));
    }

    private Farmer authenticatedFarmer(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return null;
        User user = userService.findByUsername(authentication.getName());
        if (user == null) user = userService.findByEmail(authentication.getName());
        if (user == null || !"FARMER".equalsIgnoreCase(user.getRole())) return null;
        return farmerRepository.findFirstByUserIdOrderByIdAsc(user.getId());
    }
}
