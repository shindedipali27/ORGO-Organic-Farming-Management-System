package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.Cart;
import com.orgo.entity.Product;
import com.orgo.repository.CartRepository;
import com.orgo.repository.ProductRepository;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;

    public CartService(
            CartRepository cartRepository,
            ProductRepository productRepository) {

        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
    }

    // Add Product To Cart
    public Cart saveCart(Cart cart) {

        // Check Customer
        if (cart.getCustomerId() == null) {
            throw new RuntimeException(
                    "Customer ID is required."
            );
        }

        // Check Product
        if (cart.getProduct() == null ||
            cart.getProduct().getId() == null) {

            throw new RuntimeException(
                    "Product is required."
            );
        }

        // Check Quantity
        if (cart.getQuantity() == null ||
            cart.getQuantity() <= 0) {

            throw new RuntimeException(
                    "Quantity must be greater than 0."
            );
        }

        Long customerId = cart.getCustomerId();
        Long productId = cart.getProduct().getId();

        // Get Complete Product From Database
        Product product = productRepository
                .findById(productId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Product not found with ID: "
                                        + productId
                        )
                );

        // Check Product Stock
        Integer availableStock = product.getQuantity();

        if (availableStock == null ||
            availableStock < cart.getQuantity()) {

            throw new RuntimeException(
                    "Insufficient stock for product: "
                            + product.getProductName()
            );
        }

        // Set Complete Product Object
        cart.setProduct(product);

        // Check Existing Cart Item
        Cart existingCart =
                cartRepository.findByCustomerIdAndProductId(
                        customerId,
                        productId
                );

        if (existingCart != null) {

            int oldQuantity =
                    existingCart.getQuantity();

            int newQuantity =
                    cart.getQuantity();

            // Check Combined Quantity With Stock
            if (availableStock <
                    oldQuantity + newQuantity) {

                throw new RuntimeException(
                        "Insufficient stock for product: "
                                + product.getProductName()
                );
            }

            existingCart.setQuantity(
                    oldQuantity + newQuantity
            );

            existingCart.setProduct(product);

            return cartRepository.save(existingCart);
        }

        // Save New Cart Item
        return cartRepository.save(cart);
    }

    // Get All Carts
    public List<Cart> getAllCarts() {

        return cartRepository.findAll();
    }

    // Get Cart By ID
    public Cart getCartById(Long id) {

        return cartRepository
                .findById(id)
                .orElse(null);
    }

    // Get Cart By Customer ID
    public List<Cart> getCartByCustomerId(
            Long customerId) {

        return cartRepository
                .findByCustomerId(customerId);
    }

    // Update Cart
    public Cart updateCart(
            Long id,
            Cart cart) {

        Cart existingCart =
                cartRepository
                        .findById(id)
                        .orElse(null);

        if (existingCart == null) {
            return null;
        }

        // Check Customer
        if (cart.getCustomerId() == null) {
            throw new RuntimeException(
                    "Customer ID is required."
            );
        }

        // Check Product
        if (cart.getProduct() == null ||
            cart.getProduct().getId() == null) {

            throw new RuntimeException(
                    "Product is required."
            );
        }

        // Check Quantity
        if (cart.getQuantity() == null ||
            cart.getQuantity() <= 0) {

            throw new RuntimeException(
                    "Quantity must be greater than 0."
            );
        }

        // Get Complete Product
        Product product = productRepository
                .findById(
                        cart.getProduct().getId()
                )
                .orElseThrow(() ->
                        new RuntimeException(
                                "Product not found."
                        )
                );

        // Check Stock
        Integer availableStock =
                product.getQuantity();

        if (availableStock == null ||
            availableStock < cart.getQuantity()) {

            throw new RuntimeException(
                    "Insufficient stock for product: "
                            + product.getProductName()
            );
        }

        existingCart.setCustomerId(
                cart.getCustomerId()
        );

        existingCart.setProduct(product);

        existingCart.setQuantity(
                cart.getQuantity()
        );

        return cartRepository.save(existingCart);
    }

    // Delete Cart
    public boolean deleteCart(Long id) {

        if (!cartRepository.existsById(id)) {
            return false;
        }

        cartRepository.deleteById(id);

        return true;
    }
}