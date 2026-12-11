package com.orgo.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "organic_verifications")
public class OrganicVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long farmerId;

    private Long productId;

    private String documentName;

    private String documentPath;

    private String status;

    @Column(length = 2000)
    private String remarks;

    private LocalDateTime submittedAt;

    public OrganicVerification() {
    }

    public OrganicVerification(Long id,
                               Long farmerId,
                               Long productId,
                               String documentName,
                               String documentPath,
                               String status,
                               String remarks,
                               LocalDateTime submittedAt) {

        this.id = id;
        this.farmerId = farmerId;
        this.productId = productId;
        this.documentName = documentName;
        this.documentPath = documentPath;
        this.status = status;
        this.remarks = remarks;
        this.submittedAt = submittedAt;
    }

    // Getters and Setters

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

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public String getDocumentName() {
        return documentName;
    }

    public void setDocumentName(String documentName) {
        this.documentName = documentName;
    }

    public String getDocumentPath() {
        return documentPath;
    }

    public void setDocumentPath(String documentPath) {
        this.documentPath = documentPath;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(LocalDateTime submittedAt) {
        this.submittedAt = submittedAt;
    }
}