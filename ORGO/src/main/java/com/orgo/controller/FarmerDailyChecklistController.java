package com.orgo.controller;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.orgo.entity.Farmer;
import com.orgo.entity.FarmerDailyChecklist;
import com.orgo.entity.User;
import com.orgo.repository.FarmerDailyChecklistRepository;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/farmer/checklist")
public class FarmerDailyChecklistController {

    private final FarmerDailyChecklistRepository checklistRepository;
    private final UserService userService;

    public FarmerDailyChecklistController(
            FarmerDailyChecklistRepository checklistRepository,
            UserService userService) {
        this.checklistRepository = checklistRepository;
        this.userService = userService;
    }

    @GetMapping("/today")
    public ResponseEntity<?> getToday(Authentication authentication) {
        Farmer farmer = resolveFarmer(authentication);
        if (farmer == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authenticated farmer profile was not found."));
        }

        LocalDate today = LocalDate.now();
        FarmerDailyChecklist checklist = checklistRepository
                .findByFarmerIdAndChecklistDate(farmer.getId(), today)
                .orElseGet(() -> emptyChecklist(farmer.getId(), today));

        return ResponseEntity.ok(toResponse(checklist));
    }

    @PutMapping("/today")
    public ResponseEntity<?> saveToday(
            Authentication authentication,
            @RequestBody Map<String, Boolean> request) {
        Farmer farmer = resolveFarmer(authentication);
        if (farmer == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authenticated farmer profile was not found."));
        }

        LocalDate today = LocalDate.now();
        FarmerDailyChecklist checklist = checklistRepository
                .findByFarmerIdAndChecklistDate(farmer.getId(), today)
                .orElseGet(() -> emptyChecklist(farmer.getId(), today));

        checklist.setWaterChecked(Boolean.TRUE.equals(request.get("waterChecked")));
        checklist.setCropHealthChecked(Boolean.TRUE.equals(request.get("cropHealthChecked")));
        checklist.setPestsChecked(Boolean.TRUE.equals(request.get("pestsChecked")));
        checklist.setRecordsUpdated(Boolean.TRUE.equals(request.get("recordsUpdated")));

        return ResponseEntity.ok(toResponse(checklistRepository.save(checklist)));
    }

    private Farmer resolveFarmer(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            return null;
        }

        User user = userService.findByUsername(authentication.getName());
        if (user == null) {
            user = userService.findByEmail(authentication.getName());
        }
        if (user == null || !"FARMER".equalsIgnoreCase(user.getRole())) {
            return null;
        }
        return userService.getFarmerProfile(user.getId());
    }

    private FarmerDailyChecklist emptyChecklist(Long farmerId, LocalDate date) {
        FarmerDailyChecklist checklist = new FarmerDailyChecklist();
        checklist.setFarmerId(farmerId);
        checklist.setChecklistDate(date);
        return checklist;
    }

    private Map<String, Object> toResponse(FarmerDailyChecklist checklist) {
        Map<String, Object> response = new HashMap<>();
        response.put("date", checklist.getChecklistDate().toString());
        response.put("waterChecked", checklist.isWaterChecked());
        response.put("cropHealthChecked", checklist.isCropHealthChecked());
        response.put("pestsChecked", checklist.isPestsChecked());
        response.put("recordsUpdated", checklist.isRecordsUpdated());
        return response;
    }
}
