package com.orgo.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String productName;
    private String category;
    private Double price;
    private Integer quantity;
    private String unit = "kg";
    private String description;
    private String image;
    private String organicStatus;
    private String approvalStatus;

    @ManyToOne
    @JoinColumn(name = "farmer_id")
    private Farmer farmer;

    public Product() {
    }

    public Product(Long id, String productName, String category,
                   Double price, Integer quantity, String unit,
                   String description, String image,
                   String organicStatus, String approvalStatus,
                   Farmer farmer) {
        this.id = id;
        this.productName = productName;
        this.category = category;
        this.price = price;
        this.quantity = quantity;
        this.unit = (unit == null || unit.isBlank()) ? "kg" : unit;
        this.description = description;
        this.image = image;
        this.organicStatus = organicStatus;
        this.approvalStatus = approvalStatus;
        this.farmer = farmer;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public Double getPrice() { return price; }
    public void setPrice(Double price) { this.price = price; }

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) {
        this.unit = (unit == null || unit.isBlank()) ? "kg" : unit;
    }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public String getOrganicStatus() { return organicStatus; }
    public void setOrganicStatus(String organicStatus) { this.organicStatus = organicStatus; }

    public String getApprovalStatus() { return approvalStatus; }
    public void setApprovalStatus(String approvalStatus) { this.approvalStatus = approvalStatus; }

    public Farmer getFarmer() { return farmer; }
    public void setFarmer(Farmer farmer) { this.farmer = farmer; }
}
