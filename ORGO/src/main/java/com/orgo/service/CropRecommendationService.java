
package com.orgo.service;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.orgo.entity.CropRecommendation;
import com.orgo.repository.CropRecommendationRepository;

@Service
public class CropRecommendationService {

    private final CropRecommendationRepository repository;

    public CropRecommendationService(
            CropRecommendationRepository repository) {
        this.repository = repository;
    }

    public CropRecommendation saveRecommendation(
            CropRecommendation recommendation) {
        return repository.save(recommendation);
    }

    public List<CropRecommendation> getRecommendationsForFarmer(
            Long farmerUserId) {
        return repository.findByFarmerUserIdOrderByIdDesc(farmerUserId);
    }

    public CropRecommendation getRecommendationByIdForFarmer(
            Long id, Long farmerUserId) {
        return repository.findByIdAndFarmerUserId(id, farmerUserId)
                .orElse(null);
    }

    @Transactional
    public CropRecommendation updateRecommendation(
            Long id, CropRecommendation incoming, Long farmerUserId) {

        CropRecommendation existing =
                getRecommendationByIdForFarmer(id, farmerUserId);

        if (existing == null) {
            return null;
        }

        existing.setSoilType(incoming.getSoilType());
        existing.setSeason(incoming.getSeason());
        existing.setWaterAvailability(incoming.getWaterAvailability());
        existing.setLandArea(incoming.getLandArea());
        existing.setRecommendedCrops(incoming.getRecommendedCrops());
        existing.setGrowingPeriod(incoming.getGrowingPeriod());
        existing.setWaterRequirement(incoming.getWaterRequirement());
        existing.setOrganicTips(incoming.getOrganicTips());

        return repository.save(existing);
    }

    public boolean deleteRecommendation(Long id, Long farmerUserId) {
        if (!repository.existsByIdAndFarmerUserId(id, farmerUserId)) {
            return false;
        }

        repository.deleteByIdAndFarmerUserId(id, farmerUserId);
        return true;
    }

    // Crop recommendations for supported soil types and seasons.
    private static final Map<String, Map<String, List<String>>> RULES =
            Map.of(
                "Black Soil", Map.of(
                    "Kharif", List.of("Soybean", "Tur", "Groundnut", "Tomato"),
                    "Rabi", List.of("Chickpea", "Wheat"),
                    "Zaid", List.of("Watermelon", "Cucumber")
                ),
                "Red Soil", Map.of(
                    "Kharif", List.of("Groundnut", "Millet"),
                    "Rabi", List.of("Chickpea", "Mustard"),
                    "Zaid", List.of("Cucumber", "Watermelon")
                ),
                "Alluvial Soil", Map.of(
                    "Kharif", List.of("Rice", "Maize"),
                    "Rabi", List.of("Wheat", "Peas"),
                    "Zaid", List.of("Cucumber", "Vegetables")
                ),
                "Laterite Soil", Map.of(
                    "Kharif", List.of("Rice", "Millet"),
                    "Rabi", List.of("Pulses", "Vegetables"),
                    "Zaid", List.of("Vegetables", "Cucumber")
                ),
                "Sandy Soil", Map.of(
                    "Kharif", List.of("Millet", "Groundnut"),
                    "Rabi", List.of("Carrot", "Mustard"),
                    "Zaid", List.of("Watermelon", "Cucumber")
                ),
                "Clay Soil", Map.of(
                    "Kharif", List.of("Rice", "Vegetables"),
                    "Rabi", List.of("Wheat", "Peas"),
                    "Zaid", List.of("Vegetables", "Pulses")
                ),
                "Other", Map.of(
                    "Kharif", List.of("Millet", "Pulses"),
                    "Rabi", List.of("Pulses", "Vegetables"),
                    "Zaid", List.of("Seasonal vegetables")
                )
            );

    @Transactional
    public CropRecommendation generateRecommendation(
            String soilType,
            String season,
            String waterAvailability,
            Double landArea,
            Long farmerUserId) {

        if (soilType == null || soilType.isBlank()
                || season == null || season.isBlank()
                || waterAvailability == null
                || waterAvailability.isBlank()
                || landArea == null || landArea <= 0
                || farmerUserId == null) {

            throw new IllegalArgumentException(
                    "Please provide valid soil, season, water and land area.");
        }

        // Match input without case-sensitivity issues.
        String soil = findKey(RULES, soilType);

        if (soil == null) {
            throw new IllegalArgumentException(
                    "Unsupported soil type: " + soilType);
        }

        String selectedSeason =
                findKey(RULES.get(soil), season);

        if (selectedSeason == null) {
            throw new IllegalArgumentException(
                    "Unsupported season: " + season);
        }

        String water = waterAvailability.trim();

        if (!water.equalsIgnoreCase("Low")
                && !water.equalsIgnoreCase("Medium")
                && !water.equalsIgnoreCase("High")) {

            throw new IllegalArgumentException(
                    "Water availability must be Low, Medium or High.");
        }

        List<String> crops = RULES.get(soil).get(selectedSeason);

        // Prefer selected lower-water-demand crops when water is low.
        if (water.equalsIgnoreCase("Low")) {
            List<String> lowWaterCrops = crops.stream()
                    .filter(crop -> List.of(
                            "Millet",
                            "Chickpea",
                            "Mustard",
                            "Pulses",
                            "Groundnut"
                    ).contains(crop))
                    .toList();

            if (!lowWaterCrops.isEmpty()) {
                crops = lowWaterCrops;
            }
        }

        CropRecommendation recommendation = new CropRecommendation();

        recommendation.setFarmerUserId(farmerUserId);
        recommendation.setSoilType(soil);
        recommendation.setSeason(selectedSeason);
        recommendation.setWaterAvailability(
                water.substring(0, 1).toUpperCase()
                        + water.substring(1).toLowerCase());
        recommendation.setLandArea(landArea);
        recommendation.setRecommendedCrops(
                String.join(", ", crops));
        recommendation.setGrowingPeriod("90-120 days");
        recommendation.setWaterRequirement(
                recommendation.getWaterAvailability());
        recommendation.setOrganicTips(
                "Use organic manure and compost, monitor pests regularly, "
                + "follow crop rotation and manage irrigation properly. "
                + "Confirm local suitability with an agricultural expert.");

        // Save recommendation in the database for the logged-in farmer.
        return repository.save(recommendation);
    }

    private String findKey(
            Map<String, ?> options, String requested) {

        if (requested == null) {
            return null;
        }

        return options.keySet().stream()
                .filter(key -> key.equalsIgnoreCase(requested.trim()))
                .findFirst()
                .orElse(null);
    }
}
