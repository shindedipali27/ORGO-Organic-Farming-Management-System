package com.orgo.controller;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.dto.ContactMessageRequest;
import com.orgo.entity.ContactMessage;
import com.orgo.repository.ContactMessageRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/contact-messages")
public class ContactMessageController {

    private static final Map<String, Set<String>> ROLE_ENQUIRIES = Map.of(
            "CUSTOMER", Set.of(
                    "Customer Support",
                    "Product Enquiry",
                    "Order & Delivery",
                    "Payment / Checkout Issue",
                    "Technical Issue",
                    "Other"),
            "FARMER", Set.of(
                    "Farmer Support",
                    "Farm Profile Issue",
                    "Crop Management",
                    "Crop Recommendation",
                    "Product Listing / Approval",
                    "Orders & Earnings",
                    "Organic Verification",
                    "Technical Issue",
                    "Other"),
            "ADMIN", Set.of(
                    "Admin Support",
                    "User / Farmer Management",
                    "Platform Management",
                    "Technical Issue",
                    "Other")
    );

    private final ContactMessageRepository contactMessageRepository;

    public ContactMessageController(ContactMessageRepository contactMessageRepository) {
        this.contactMessageRepository = contactMessageRepository;
    }

    // Only authenticated ORGO accounts can submit role-specific enquiries.
    @PostMapping
    public ResponseEntity<?> submitContactMessage(
            @Valid @RequestBody ContactMessageRequest request,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in to contact ORGO support."));
        }

        String role = authentication.getAuthorities().stream()
                .map(authority -> authority.getAuthority())
                .filter(authority -> authority.startsWith("ROLE_"))
                .map(authority -> authority.substring(5).trim().toUpperCase())
                .findFirst()
                .orElse("");

        // Existing ORGO navigation treats legacy USER accounts as CUSTOMER.
        if ("USER".equals(role)) {
            role = "CUSTOMER";
        }

        Set<String> allowedEnquiries = ROLE_ENQUIRIES.get(role);
        if (allowedEnquiries == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Your account role cannot submit a contact enquiry."));
        }

        String selectedSubject = request.getSubject() == null
                ? "" : request.getSubject().trim();
        if (!allowedEnquiries.contains(selectedSubject)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "This enquiry type is not available for your account role."));
        }

        ContactMessage contactMessage = new ContactMessage();
        contactMessage.setName(request.getName().trim());
        contactMessage.setEmail(request.getEmail().trim().toLowerCase());
        contactMessage.setMobile(request.getMobile().trim());
        contactMessage.setSubject(selectedSubject);
        contactMessage.setRole(role);
        contactMessage.setMessage(request.getMessage().trim());
        contactMessage.setStatus("NEW");

        ContactMessage saved = contactMessageRepository.save(contactMessage);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "success", true,
                "message", "Your message has been submitted successfully. ORGO support will contact you.",
                "id", saved.getId()
        ));
    }

    // Admin-only status workflow: NEW -> READ -> RESOLVED.
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateContactMessageStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {

        String status = request == null ? null : request.get("status");
        if (status == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Status is required."));
        }

        final String normalizedStatus = status.trim().toUpperCase();
        if (!List.of("NEW", "READ", "RESOLVED").contains(normalizedStatus)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid contact message status."));
        }

        ContactMessage contactMessage = contactMessageRepository.findById(id).orElse(null);
        if (contactMessage == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Contact message not found."));
        }

        contactMessage.setStatus(normalizedStatus);
        return ResponseEntity.ok(contactMessageRepository.save(contactMessage));
    }

    // Admin-only endpoint for reviewing submissions from the database.
    @GetMapping
    public ResponseEntity<?> getContactMessages(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in as an administrator."));
        }

        List<ContactMessage> messages = contactMessageRepository.findAllByOrderByCreatedAtDesc();
        return ResponseEntity.ok(messages);
    }
}
