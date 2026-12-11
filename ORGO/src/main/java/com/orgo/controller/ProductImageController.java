
package com.orgo.controller;

import java.io.IOException;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.orgo.service.ProductImageService;

@RestController
@RequestMapping("/api/products/images")
@CrossOrigin
public class ProductImageController {

    private final ProductImageService productImageService;

    public ProductImageController(
            ProductImageService productImageService) {
        this.productImageService = productImageService;
    }

    @PostMapping(
        value = "/upload",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> uploadProductImage(
            @RequestParam("image") MultipartFile image,
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                        String.valueOf(authentication.getPrincipal()))) {

            throw new AccessDeniedException(
                    "Please log in as a farmer first.");
        }

        boolean isFarmer = authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        "ROLE_FARMER".equals(authority.getAuthority()));

        if (!isFarmer) {
            throw new AccessDeniedException(
                    "Only farmers can upload product images.");
        }

        try {
            String imagePath =
                    productImageService.uploadProductImage(image);

            return ResponseEntity.ok(
                    Map.of("image", imagePath));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (IOException e) {
            return ResponseEntity.status(
                    HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "message",
                            "Unable to save product image."));
        }
    }
}
