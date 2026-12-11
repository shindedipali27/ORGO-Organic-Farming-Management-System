
package com.orgo.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "farms")
public class Farm {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long farmerId;

    private String farmName;

    private String location;

    private Double area;

    private String landUnit;

    private String farmingMethod;

    public Farm() {
    }

    public Farm(Long id, Long farmerId, String farmName, String location,
                Double area, String landUnit, String farmingMethod) {

        this.id = id;
        this.farmerId = farmerId;
        this.farmName = farmName;
        this.location = location;
        this.area = area;
        this.landUnit = landUnit;
        this.farmingMethod = farmingMethod;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getFarmerId() {
        return farmerId;
    }

    public void setFarmerId(Long farmerId) {
        this.farmerId = farmerId;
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

    public String getLandUnit() {
        return landUnit;
    }

    public void setLandUnit(String landUnit) {
        this.landUnit = landUnit;
    }

    public String getFarmingMethod() {
        return farmingMethod;
    }

    public void setFarmingMethod(String farmingMethod) {
        this.farmingMethod = farmingMethod;
    }
}
