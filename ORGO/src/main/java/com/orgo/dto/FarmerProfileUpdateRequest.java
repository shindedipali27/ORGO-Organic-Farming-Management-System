package com.orgo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * Editable fields for the currently authenticated farmer's profile.
 * User ID, farmer ID, account status and organic verification are intentionally
 * absent so the client cannot change ownership or approval state.
 */
public class FarmerProfileUpdateRequest {

    @NotBlank(message = "Full name is required.")
    @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
    private String fullName;

    @NotBlank(message = "Mobile number is required.")
    @Size(max = 30, message = "Mobile number is too long.")
    private String phone;

    @NotBlank(message = "Please select your gender.")
    @Pattern(
        regexp = "(?i)MALE|FEMALE|OTHER|PREFER_NOT_TO_SAY",
        message = "Please select a valid gender option."
    )
    private String gender;

    @NotBlank(message = "Address is required.")
    @Size(min = 5, max = 255, message = "Address must be between 5 and 255 characters.")
    private String address;

    @NotBlank(message = "Farm name is required.")
    @Size(max = 255, message = "Farm name is too long.")
    private String farmName;

    @NotBlank(message = "Farm location is required.")
    @Size(max = 255, message = "Farm location is too long.")
    private String location;

    @NotNull(message = "Land area is required.")
    @Positive(message = "Land area must be greater than zero.")
    private Double area;

    @NotBlank(message = "Land unit is required.")
    @Size(max = 40, message = "Land unit is too long.")
    private String landUnit;

    @NotBlank(message = "Farming method is required.")
    @Size(max = 100, message = "Farming method is too long.")
    private String farmingMethod;

    @NotBlank(message = "Main crops are required.")
    @Size(max = 255, message = "Main crops is too long.")
    private String mainCrops;

    public FarmerProfileUpdateRequest() {
    }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getFarmName() { return farmName; }
    public void setFarmName(String farmName) { this.farmName = farmName; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public Double getArea() { return area; }
    public void setArea(Double area) { this.area = area; }

    public String getLandUnit() { return landUnit; }
    public void setLandUnit(String landUnit) { this.landUnit = landUnit; }

    public String getFarmingMethod() { return farmingMethod; }
    public void setFarmingMethod(String farmingMethod) { this.farmingMethod = farmingMethod; }

    public String getMainCrops() { return mainCrops; }
    public void setMainCrops(String mainCrops) { this.mainCrops = mainCrops; }
}
