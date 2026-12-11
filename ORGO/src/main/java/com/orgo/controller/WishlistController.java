package com.orgo.controller;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Customer;
import com.orgo.entity.Product;
import com.orgo.entity.User;
import com.orgo.entity.Wishlist;
import com.orgo.service.UserService;
import com.orgo.service.WishlistService;

@RestController
@RequestMapping("/api/wishlist")
@CrossOrigin
public class WishlistController {
    private static final Logger log = LoggerFactory.getLogger(WishlistController.class);

    private final WishlistService wishlistService;
    private final UserService userService;

    public WishlistController(WishlistService wishlistService, UserService userService) {
        this.wishlistService = wishlistService;
        this.userService = userService;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> addToWishlist(
            @RequestBody Wishlist wishlist,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        if (wishlist == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Wishlist details are required."));
        }

        if (wishlist.getCustomerId() != null
                && !customer.getId().equals(wishlist.getCustomerId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You cannot modify another customer's Wishlist."));
        }

        // The authenticated session is the source of truth for ownership.
        wishlist.setCustomerId(customer.getId());

        try {
            Wishlist saved = wishlistService.saveWishlist(wishlist);
            return ResponseEntity.ok(toDto(saved));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        } catch (Exception ex) {
            log.error("Failed to add product to wishlist. customerId={}, productId={}",
                    customer.getId(),
                    wishlist.getProduct() == null ? null : wishlist.getProduct().getId(),
                    ex);
            return ResponseEntity.internalServerError().body(Map.of(
                    "message", "Wishlist save failed. Check the Spring Boot console for the detailed database error.",
                    "errorType", ex.getClass().getSimpleName()));
        }
    }

    // Return only the current customer's Wishlist.
    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAllWishlists(Authentication authentication) {
        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        return ResponseEntity.ok(wishlistService.getWishlistByCustomerId(customer.getId())
                .stream().map(this::toDto).collect(Collectors.toList()));
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getWishlistById(
            @PathVariable Long id,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        Wishlist row = wishlistService.getWishlistById(id);
        if (row == null || !customer.getId().equals(row.getCustomerId())) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(toDto(row));
    }

    @GetMapping("/customer/{customerId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getWishlistByCustomerId(
            @PathVariable Long customerId,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        if (!customer.getId().equals(customerId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You cannot view another customer's Wishlist."));
        }

        return ResponseEntity.ok(wishlistService.getWishlistByCustomerId(customer.getId())
                .stream().map(this::toDto).collect(Collectors.toList()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteWishlist(
            @PathVariable Long id,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        Wishlist row = wishlistService.getWishlistById(id);
        if (row == null || !customer.getId().equals(row.getCustomerId())) {
            return ResponseEntity.notFound().build();
        }

        wishlistService.deleteWishlist(id);
        return ResponseEntity.noContent().build();
    }

    private Customer getAuthenticatedCustomer(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))
                || authentication.getAuthorities().stream()
                    .noneMatch(a -> "ROLE_CUSTOMER".equals(a.getAuthority())
                            || "ROLE_USER".equals(a.getAuthority()))) {
            return null;
        }

        User user = userService.findByUsername(authentication.getName());
        if (user == null) user = userService.findByEmail(authentication.getName());
        if (user == null) return null;

        String role = user.getRole() == null ? "" : user.getRole().replace("ROLE_", "").toUpperCase();
        if (!"CUSTOMER".equals(role) && !"USER".equals(role)) return null;

        return userService.getCustomerProfile(user.getId());
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("message", "Please log in with your customer account to access Wishlist."));
    }

    private Map<String, Object> toDto(Wishlist row) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", row.getId());
        result.put("customerId", row.getCustomerId());
        Product p = row.getProduct();
        if (p != null) {
            Map<String, Object> product = new LinkedHashMap<>();
            product.put("id", p.getId());
            product.put("productName", p.getProductName());
            product.put("category", p.getCategory());
            product.put("price", p.getPrice());
            product.put("quantity", p.getQuantity());
            product.put("unit", p.getUnit());
            product.put("description", p.getDescription());
            product.put("image", p.getImage());
            product.put("organicStatus", p.getOrganicStatus());
            result.put("product", product);
        }
        return result;
    }
}
