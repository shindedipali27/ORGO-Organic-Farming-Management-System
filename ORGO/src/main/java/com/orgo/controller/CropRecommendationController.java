package com.orgo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.CropRecommendation;
import com.orgo.entity.User;
import com.orgo.repository.UserRepository;
import com.orgo.service.CropRecommendationService;

@RestController
@RequestMapping("/api/recommendations")
@CrossOrigin
public class CropRecommendationController {

    private final CropRecommendationService recommendationService;
    private final UserRepository userRepository;

    public CropRecommendationController(CropRecommendationService recommendationService,
            UserRepository userRepository) {
        this.recommendationService = recommendationService;
        this.userRepository = userRepository;
    }

    private User currentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) return null;
        String login = authentication.getName();
        User user = userRepository.findByUsername(login);
        if (user == null) user = userRepository.findByEmail(login);
        return user;
    }

    private ResponseEntity<?> unauthorized() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("message", "Please log in with your farmer account."));
    }

    @PostMapping
    public ResponseEntity<?> createRecommendation(@RequestBody CropRecommendation recommendation,
            Authentication authentication) {
        User user = currentUser(authentication);
        if (user == null) return unauthorized();
        recommendation.setId(null);
        recommendation.setFarmerUserId(user.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(recommendationService.saveRecommendation(recommendation));
    }

    // Default list endpoint is also scoped to the current farmer; never return everybody's records.
    @GetMapping
    public ResponseEntity<?> getMyRecommendations(Authentication authentication) {
        User user = currentUser(authentication);
        if (user == null) return unauthorized();
        return ResponseEntity.ok(recommendationService.getRecommendationsForFarmer(user.getId()));
    }

    @GetMapping("/history")
    public ResponseEntity<?> getMyRecommendationHistory(Authentication authentication) {
        User user = currentUser(authentication);
        if (user == null) return unauthorized();
        return ResponseEntity.ok(recommendationService.getRecommendationsForFarmer(user.getId()));
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateRecommendation(@RequestParam String soilType,
            @RequestParam String season, @RequestParam String waterAvailability,
            @RequestParam Double landArea, Authentication authentication) {
        User user = currentUser(authentication);
        if (user == null) return unauthorized();
        try {
            CropRecommendation recommendation = recommendationService.generateRecommendation(
                    soilType, season, waterAvailability, landArea, user.getId());
            if (recommendation == null) {
                return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                        .body(Map.of("message", "No recommendation rule matches these inputs yet."));
            }
            return ResponseEntity.ok(recommendation);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(Map.of("message", exception.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getRecommendationById(@PathVariable Long id, Authentication authentication) {
        User user = currentUser(authentication);
        if (user == null) return unauthorized();
        CropRecommendation recommendation = recommendationService.getRecommendationByIdForFarmer(id, user.getId());
        return recommendation == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(recommendation);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateRecommendation(@PathVariable Long id,
            @RequestBody CropRecommendation recommendation, Authentication authentication) {
        User user = currentUser(authentication);
        if (user == null) return unauthorized();
        CropRecommendation updated = recommendationService.updateRecommendation(id, recommendation, user.getId());
        return updated == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteRecommendation(@PathVariable Long id, Authentication authentication) {
        User user = currentUser(authentication);
        if (user == null) return unauthorized();
        return recommendationService.deleteRecommendation(id, user.getId())
                ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }
}
