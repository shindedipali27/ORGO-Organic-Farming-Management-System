package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.Product;
import com.orgo.entity.Review;
import com.orgo.repository.ProductRepository;
import com.orgo.repository.ReviewRepository;

@Service
public class AdminReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;

    public AdminReviewService(
            ReviewRepository reviewRepository,
            ProductRepository productRepository) {

        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
    }

    // Get all reviews
    public List<Review> getAllReviews() {
        return reviewRepository.findAll();
    }

    // Get review by ID
    public Review getReviewById(Long id) {
        return reviewRepository.findById(id).orElse(null);
    }

    // Get reviews by product
    public List<Review> getReviewsByProductId(Long productId) {
        return reviewRepository.findByProductId(productId);
    }

    // Get reviews by customer
    public List<Review> getReviewsByCustomerId(Long customerId) {
        return reviewRepository.findByCustomerId(customerId);
    }

    // Update review
    public Review updateReview(Long id, Review review) {

        Review existingReview =
                reviewRepository.findById(id).orElse(null);

        if (existingReview == null) {
            return null;
        }

        existingReview.setCustomerId(review.getCustomerId());

        if (review.getProduct() != null
                && review.getProduct().getId() != null) {

            Product product =
                    productRepository.findById(
                            review.getProduct().getId()
                    ).orElse(null);

            if (product == null) {
                return null;
            }

            existingReview.setProduct(product);
        }

        existingReview.setRating(review.getRating());
        existingReview.setComment(review.getComment());

        return reviewRepository.save(existingReview);
    }

    // Delete review
    public boolean deleteReview(Long id) {

        if (!reviewRepository.existsById(id)) {
            return false;
        }

        reviewRepository.deleteById(id);
        return true;
    }
}