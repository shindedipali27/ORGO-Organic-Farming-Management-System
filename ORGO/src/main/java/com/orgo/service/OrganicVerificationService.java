package com.orgo.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.orgo.entity.OrganicVerification;
import com.orgo.repository.OrganicVerificationRepository;
import com.orgo.repository.FarmerRepository;
import com.orgo.entity.Farmer;

@Service
public class OrganicVerificationService {

    @Autowired
    private OrganicVerificationRepository verificationRepository;

    @Autowired
    private FarmerRepository farmerRepository;

    @Autowired
    private NotificationService notificationService;

    // Upload Organic Verification Document
    public OrganicVerification uploadVerification(
            Long farmerId,
            Long productId,
            MultipartFile document,
            String remarks) throws IOException {

        if (document == null || document.isEmpty()) {
            throw new IllegalArgumentException(
                    "Organic verification document is required"
            );
        }

        String originalFileName = document.getOriginalFilename();

        if (originalFileName == null || originalFileName.isBlank()) {
            throw new IllegalArgumentException(
                    "Invalid document name"
            );
        }

        String fileName = originalFileName.toLowerCase();

        if (!(fileName.endsWith(".pdf")
                || fileName.endsWith(".jpg")
                || fileName.endsWith(".jpeg")
                || fileName.endsWith(".png"))) {

            throw new IllegalArgumentException(
                    "Only PDF, JPG, JPEG and PNG files are allowed"
            );
        }

        // Create upload directory
        Path uploadDirectory =
                Paths.get("uploads/organic-certificates");

        Files.createDirectories(uploadDirectory);

        // Generate unique file name
        String extension = "";

        int dotIndex = originalFileName.lastIndexOf(".");

        if (dotIndex >= 0) {
            extension = originalFileName.substring(dotIndex);
        }

        String uniqueFileName =
                UUID.randomUUID().toString() + extension;

        Path filePath =
                uploadDirectory.resolve(uniqueFileName);

        // Save physical file
        Files.copy(
                document.getInputStream(),
                filePath
        );

        // Save verification information in database
        OrganicVerification verification =
                new OrganicVerification();

        verification.setFarmerId(farmerId);
        verification.setProductId(productId);
        verification.setDocumentName(originalFileName);
        verification.setDocumentPath(filePath.toString());
        verification.setStatus("PENDING");
        verification.setRemarks(remarks);
        verification.setSubmittedAt(LocalDateTime.now());

        OrganicVerification savedVerification = verificationRepository.save(verification);
        Farmer submittingFarmer = farmerRepository.findById(farmerId).orElse(null);
        String farmerName = submittingFarmer == null || submittingFarmer.getFullName() == null
                ? "A farmer" : submittingFarmer.getFullName();
        notificationService.notifyAdmins("New Organic Verification Request",
                farmerName + " submitted an organic verification request for review.",
                "ORGANIC_VERIFICATION");
        return savedVerification;
    }

    // Get All Verifications
    public List<OrganicVerification> getAllVerifications() {
        return verificationRepository.findAll();
    }

    // Get Verification By ID
    public OrganicVerification getVerificationById(Long id) {
        return verificationRepository.findById(id).orElse(null);
    }

    // Get Verifications By Farmer
    public List<OrganicVerification> getByFarmerId(Long farmerId) {
        return verificationRepository.findByFarmerId(farmerId);
    }

    // Get Verifications By Product
    public List<OrganicVerification> getByProductId(Long productId) {
        return verificationRepository.findByProductId(productId);
    }

    // Get Verifications By Status
    public List<OrganicVerification> getByStatus(String status) {
        return verificationRepository.findByStatus(status);
    }

    // Approve Verification
    public OrganicVerification approveVerification(
            Long id,
            String remarks) {

        OrganicVerification verification =
                verificationRepository.findById(id).orElse(null);

        if (verification == null) {
            return null;
        }

        String oldStatus = verification.getStatus();
        verification.setStatus("APPROVED");
        verification.setRemarks(remarks);

        OrganicVerification saved = verificationRepository.save(verification);
        if (oldStatus == null || !"APPROVED".equalsIgnoreCase(oldStatus.trim())) {
            Farmer farmer = saved.getFarmerId() == null ? null
                    : farmerRepository.findById(saved.getFarmerId()).orElse(null);
            if (farmer != null && farmer.getUserId() != null) {
                notificationService.organicVerificationApproved(
                        farmer.getUserId(), saved.getId());
            }
        }
        return saved;
    }

    // Reject Verification
    public OrganicVerification rejectVerification(
            Long id,
            String remarks) {

        OrganicVerification verification =
                verificationRepository.findById(id).orElse(null);

        if (verification == null) {
            return null;
        }

        String oldStatus = verification.getStatus();
        verification.setStatus("REJECTED");
        verification.setRemarks(remarks);

        OrganicVerification saved = verificationRepository.save(verification);
        if (oldStatus == null || !"REJECTED".equalsIgnoreCase(oldStatus.trim())) {
            Farmer farmer = saved.getFarmerId() == null ? null
                    : farmerRepository.findById(saved.getFarmerId()).orElse(null);
            if (farmer != null && farmer.getUserId() != null) {
                notificationService.organicVerificationRejected(
                        farmer.getUserId(), saved.getId());
            }
        }
        return saved;
    }

    // Delete Verification
    public boolean deleteVerification(Long id) {

        if (!verificationRepository.existsById(id)) {
            return false;
        }

        verificationRepository.deleteById(id);
        return true;
    }
}