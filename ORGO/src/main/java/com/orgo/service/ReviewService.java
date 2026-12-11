package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.Review;
import com.orgo.repository.ReviewRepository;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;

    public ReviewService(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }

    // Create Review
    public Review saveReview(Review review) {
        return reviewRepository.save(review);
    }

    // Get All Reviews
    public List<Review> getAllReviews() {
        return reviewRepository.findAll();
    }

    // Get Review By ID
    public Review getReviewById(Long id) {
        return reviewRepository.findById(id).orElse(null);
    }

    // Get Reviews By Product
    public List<Review> getReviewsByProductId(Long productId) {
        return reviewRepository.findByProductId(productId);
    }

    // Get Reviews By Customer
    public List<Review> getReviewsByCustomerId(Long customerId) {
        return reviewRepository.findByCustomerId(customerId);
    }

    // Get Reviews By Rating
    public List<Review> getReviewsByRating(Integer rating) {
        return reviewRepository.findByRating(rating);
    }

    // Calculate Average Rating Of Product
    public Double getAverageRatingByProductId(Long productId) {

        List<Review> reviews =
                reviewRepository.findByProductId(productId);

        if (reviews == null || reviews.isEmpty()) {
            return 0.0;
        }

        double totalRating = 0;

        for (Review review : reviews) {
            if (review.getRating() != null) {
                totalRating += review.getRating();
            }
        }

        return totalRating / reviews.size();
    }

    // Update Review
    public Review updateReview(Long id, Review review) {

        Review existingReview =
                reviewRepository.findById(id).orElse(null);

        if (existingReview == null) {
            return null;
        }

        existingReview.setCustomerId(review.getCustomerId());
        existingReview.setProduct(review.getProduct());
        existingReview.setRating(review.getRating());
        existingReview.setComment(review.getComment());

        return reviewRepository.save(existingReview);
    }

    // Delete Review
    public boolean deleteReview(Long id) {

        if (!reviewRepository.existsById(id)) {
            return false;
        }

        reviewRepository.deleteById(id);

        return true;
    }
}