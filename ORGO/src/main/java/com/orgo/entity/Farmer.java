
package com.orgo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

@Entity
@Table(name = "farmers")
public class Farmer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    private String fullName;

    private String phone;

    @Column(length = 30)
    private String gender;

    private String address;

    private String farmName;

    private String location;

    private Double area;

    private String farmingMethod;

    private String mainCrops;

    private Boolean organicVerified = false;

    private String status;

    // Admin-only display/search value; this is not persisted in farmers table.
    @Transient
    private String email;

    public Farmer() {
    }

    public Farmer(
            Long id,
            Long userId,
            String fullName,
            String phone,
            String address,
            String farmName,
            String location,
            Double area,
            String farmingMethod,
            String mainCrops,
            Boolean organicVerified,
            String status) {

        this.id = id;
        this.userId = userId;
        this.fullName = fullName;
        this.phone = phone;
        this.address = address;
        this.farmName = farmName;
        this.location = location;
        this.area = area;
        this.farmingMethod = farmingMethod;
        this.mainCrops = mainCrops;

        this.organicVerified =
                organicVerified != null ? organicVerified : false;

        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getFarmName() {
        return farmName;
    }

    public void setFarmName(String farmName) {
        this.farmName = farmName;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public Double getArea() {
        return area;
    }

    public void setArea(Double area) {
        this.area = area;
    }

    public String getFarmingMethod() {
        return farmingMethod;
    }

    public void setFarmingMethod(String farmingMethod) {
        this.farmingMethod = farmingMethod;
    }

    public String getMainCrops() {
        return mainCrops;
    }

    public void setMainCrops(String mainCrops) {
        this.mainCrops = mainCrops;
    }

    public Boolean getOrganicVerified() {
        return organicVerified;
    }

    public void setOrganicVerified(Boolean organicVerified) {
        this.organicVerified =
                organicVerified != null ? organicVerified : false;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }
}
