package com.orgo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "crop_recommendations")
public class CropRecommendation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // User account ID from users.id; set by the authenticated backend, never trusted from the browser.
    @Column(name = "farmer_user_id")
    private Long farmerUserId;

    private String soilType;
    private String season;
    private String waterAvailability;
    private Double landArea;

    private String recommendedCrops;
    private String growingPeriod;
    private String waterRequirement;

    @Column(length = 3000)
    private String organicTips;

    public CropRecommendation() { }

    public CropRecommendation(Long id, String soilType, String season,
            String waterAvailability, Double landArea, String recommendedCrops,
            String growingPeriod, String waterRequirement, String organicTips) {
        this.id = id;
        this.soilType = soilType;
        this.season = season;
        this.waterAvailability = waterAvailability;
        this.landArea = landArea;
        this.recommendedCrops = recommendedCrops;
        this.growingPeriod = growingPeriod;
        this.waterRequirement = waterRequirement;
        this.organicTips = organicTips;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getFarmerUserId() { return farmerUserId; }
    public void setFarmerUserId(Long farmerUserId) { this.farmerUserId = farmerUserId; }
    public String getSoilType() { return soilType; }
    public void setSoilType(String soilType) { this.soilType = soilType; }
    public String getSeason() { return season; }
    public void setSeason(String season) { this.season = season; }
    public String getWaterAvailability() { return waterAvailability; }
    public void setWaterAvailability(String waterAvailability) { this.waterAvailability = waterAvailability; }
    public Double getLandArea() { return landArea; }
    public void setLandArea(Double landArea) { this.landArea = landArea; }
    public String getRecommendedCrops() { return recommendedCrops; }
    public void setRecommendedCrops(String recommendedCrops) { this.recommendedCrops = recommendedCrops; }
    public String getGrowingPeriod() { return growingPeriod; }
    public void setGrowingPeriod(String growingPeriod) { this.growingPeriod = growingPeriod; }
    public String getWaterRequirement() { return waterRequirement; }
    public void setWaterRequirement(String waterRequirement) { this.waterRequirement = waterRequirement; }
    public String getOrganicTips() { return organicTips; }
    public void setOrganicTips(String organicTips) { this.organicTips = organicTips; }
}
