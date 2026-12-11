package com.orgo.controller;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.orgo.entity.Farmer;
import com.orgo.entity.OrganicVerification;
import com.orgo.entity.User;
import com.orgo.service.FarmerService;
import com.orgo.service.OrganicVerificationService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/organic-verifications")
@CrossOrigin
public class OrganicVerificationController {

    private final OrganicVerificationService verificationService;
    private final UserService userService;
    private final FarmerService farmerService;

    public OrganicVerificationController(
            OrganicVerificationService verificationService,
            UserService userService,
            FarmerService farmerService) {
        this.verificationService = verificationService;
        this.userService = userService;
        this.farmerService = farmerService;
    }

    /**
     * Upload a document for the currently logged-in farmer.
     * Farmer identity is resolved from the session; it is never trusted from
     * a client-supplied farmerId.
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadVerification(
            Authentication authentication,
            @RequestParam(required = false) Long productId,
            @RequestParam("document") MultipartFile document,
            @RequestParam(required = false) String remarks) {
        Farmer farmer = resolveCurrentFarmer(authentication);
        if (farmer == null) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in with a farmer account."));
        }

        try {
            OrganicVerification saved = verificationService.uploadVerification(
                    farmer.getId(), productId, document, remarks);
            return ResponseEntity.ok(saved);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("message", "Could not save the certification document."));
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("message", "Document upload failed."));
        }
    }

    /** List only the current farmer's own verification documents. */
    @GetMapping("/my")
    public ResponseEntity<?> getMyVerifications(Authentication authentication) {
        Farmer farmer = resolveCurrentFarmer(authentication);
        if (farmer == null) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in with a farmer account."));
        }
        return ResponseEntity.ok(verificationService.getByFarmerId(farmer.getId()));
    }

    // Admin list
    @GetMapping
    public ResponseEntity<List<OrganicVerification>> getAllVerifications() {
        return ResponseEntity.ok(verificationService.getAllVerifications());
    }

    // Fetch one verification (security rules limit this to farmer/admin).
    @GetMapping("/{id}")
    public ResponseEntity<OrganicVerification> getVerificationById(@PathVariable Long id) {
        OrganicVerification verification = verificationService.getVerificationById(id);
        return verification == null
                ? ResponseEntity.notFound().build()
                : ResponseEntity.ok(verification);
    }

    // Farmer route is ownership checked; admins can use the admin list endpoint.
    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<?> getByFarmerId(
            @PathVariable Long farmerId,
            Authentication authentication) {
        Farmer current = resolveCurrentFarmer(authentication);
        if (current == null || !current.getId().equals(farmerId)) {
            return ResponseEntity.status(403)
                    .body(Map.of("message", "You can only view your own verification documents."));
        }
        return ResponseEntity.ok(verificationService.getByFarmerId(current.getId()));
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<List<OrganicVerification>> getByProductId(@PathVariable Long productId) {
        return ResponseEntity.ok(verificationService.getByProductId(productId));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<OrganicVerification>> getByStatus(@PathVariable String status) {
        return ResponseEntity.ok(verificationService.getByStatus(status));
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<OrganicVerification> approveVerification(
            @PathVariable Long id,
            @RequestParam(required = false) String remarks) {
        OrganicVerification verification = verificationService.approveVerification(id, remarks);
        if (verification != null) {
            Farmer farmer = farmerService.getFarmerById(verification.getFarmerId());
            if (farmer != null) {
                farmer.setOrganicVerified(true);
                farmerService.updateFarmer(farmer.getId(), farmer);
            }
            return ResponseEntity.ok(verification);
        }
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<OrganicVerification> rejectVerification(
            @PathVariable Long id,
            @RequestParam(required = false) String remarks) {
        OrganicVerification verification = verificationService.rejectVerification(id, remarks);
        if (verification != null) {
            Farmer farmer = farmerService.getFarmerById(verification.getFarmerId());
            if (farmer != null) {
                farmer.setOrganicVerified(false);
                farmerService.updateFarmer(farmer.getId(), farmer);
            }
            return ResponseEntity.ok(verification);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVerification(@PathVariable Long id) {
        return verificationService.deleteVerification(id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    private Farmer resolveCurrentFarmer(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            return null;
        }
        String login = authentication.getName();
        User user = userService.findByUsername(login);
        if (user == null) user = userService.findByEmail(login);
        if (user == null || user.getRole() == null
                || !"FARMER".equalsIgnoreCase(user.getRole().replace("ROLE_", "").trim())) {
            return null;
        }
        return userService.getFarmerProfile(user.getId());
    }
}
