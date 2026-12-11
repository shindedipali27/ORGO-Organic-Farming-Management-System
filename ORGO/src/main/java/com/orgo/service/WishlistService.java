package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.orgo.entity.Product;
import com.orgo.entity.Wishlist;
import com.orgo.repository.ProductRepository;
import com.orgo.repository.WishlistRepository;

@Service
public class WishlistService {
    private final WishlistRepository wishlistRepository;
    private final ProductRepository productRepository;

    public WishlistService(WishlistRepository wishlistRepository, ProductRepository productRepository) {
        this.wishlistRepository = wishlistRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public Wishlist saveWishlist(Wishlist request) {
        if (request == null || request.getCustomerId() == null || request.getCustomerId() <= 0) {
            throw new IllegalArgumentException("A valid customer ID is required.");
        }
        if (request.getProduct() == null || request.getProduct().getId() == null
                || request.getProduct().getId() <= 0) {
            throw new IllegalArgumentException("A valid product ID is required.");
        }

        Long customerId = request.getCustomerId();
        Long productId = request.getProduct().getId();

        return wishlistRepository.findByCustomerIdAndProduct_Id(customerId, productId)
            .orElseGet(() -> {
                Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));

                Wishlist row = new Wishlist();
                row.setCustomerId(customerId);
                row.setProduct(product);

                // Force the database insert here so constraint/schema errors happen
                // inside this service call and are logged by the controller.
                return wishlistRepository.saveAndFlush(row);
            });
    }

    @Transactional(readOnly = true)
    public List<Wishlist> getAllWishlists() {
        return wishlistRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Wishlist getWishlistById(Long id) {
        return wishlistRepository.findById(id).orElse(null);
    }

    @Transactional(readOnly = true)
    public List<Wishlist> getWishlistByCustomerId(Long customerId) {
        return wishlistRepository.findByCustomerId(customerId);
    }

    @Transactional
    public boolean deleteWishlist(Long id) {
        if (!wishlistRepository.existsById(id)) return false;
        wishlistRepository.deleteById(id);
        return true;
    }
}
