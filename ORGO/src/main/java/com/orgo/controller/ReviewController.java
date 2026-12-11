package com.orgo.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Customer;
import com.orgo.entity.Product;
import com.orgo.entity.Review;
import com.orgo.entity.User;
import com.orgo.repository.ProductRepository;
import com.orgo.service.ReviewService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/reviews")
@CrossOrigin
public class ReviewController {

    private final ReviewService reviewService;
    private final ProductRepository productRepository;
    private final UserService userService;

    public ReviewController(ReviewService reviewService, ProductRepository productRepository, UserService userService) {
        this.reviewService = reviewService;
        this.productRepository = productRepository;
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<?> createReview(
            @RequestBody Review review, Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(java.util.Map.of("message", "Please log in with your customer account to submit a review."));
        }

        User user = userService.findByUsername(authentication.getName());
        if (user == null) user = userService.findByEmail(authentication.getName());
        if (user == null || user.getRole() == null
                || !"CUSTOMER".equalsIgnoreCase(user.getRole().replace("ROLE_", ""))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(java.util.Map.of("message", "Only customer accounts can submit reviews."));
        }

        Customer customer = userService.getCustomerProfile(user.getId());
        if (customer == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(java.util.Map.of("message", "Your customer profile was not found. Please sign in again."));
        }
        if (review.getRating() == null || review.getRating() < 1 || review.getRating() > 5) {
            return ResponseEntity.badRequest()
                    .body(java.util.Map.of("message", "Rating must be between 1 and 5."));
        }
        if (review.getComment() == null || review.getComment().trim().isEmpty()
                || review.getComment().trim().length() > 1000) {
            return ResponseEntity.badRequest()
                    .body(java.util.Map.of("message", "Review comment is required and must be at most 1000 characters."));
        }
        if (review.getProduct() == null || review.getProduct().getId() == null) {
            return ResponseEntity.badRequest()
                    .body(java.util.Map.of("message", "A valid product is required for this review."));
        }
        Product product = productRepository.findById(review.getProduct().getId()).orElse(null);
        if (product == null) {
            return ResponseEntity.badRequest()
                    .body(java.util.Map.of("message", "The selected product was not found."));
        }

        // Never trust a customer ID supplied by the browser; use the authenticated account.
        review.setId(null);
        review.setCustomerId(customer.getId());
        review.setProduct(product);
        review.setComment(review.getComment().trim());
        Review savedReview = reviewService.saveReview(review);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedReview);
    }

    @GetMapping
    public ResponseEntity<List<Review>> getAllReviews() {

        return ResponseEntity.ok(
                reviewService.getAllReviews()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<Review> getReviewById(
            @PathVariable Long id) {

        Review review =
                reviewService.getReviewById(id);

        if (review != null) {
            return ResponseEntity.ok(review);
        }

        return ResponseEntity.notFound().build();
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<List<Review>> getReviewsByProductId(
            @PathVariable Long productId) {

        return ResponseEntity.ok(
                reviewService.getReviewsByProductId(productId)
        );
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<Review>> getReviewsByCustomerId(
            @PathVariable Long customerId) {

        return ResponseEntity.ok(
                reviewService.getReviewsByCustomerId(customerId)
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<Review> updateReview(
            @PathVariable Long id,
            @RequestBody Review review) {

        Review updatedReview =
                reviewService.updateReview(id, review);

        if (updatedReview != null) {
            return ResponseEntity.ok(updatedReview);
        }

        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReview(
            @PathVariable Long id) {

        boolean deleted =
                reviewService.deleteReview(id);

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}