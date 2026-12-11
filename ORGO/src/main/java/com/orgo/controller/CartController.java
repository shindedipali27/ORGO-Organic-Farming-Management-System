package com.orgo.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Cart;
import com.orgo.entity.Customer;
import com.orgo.entity.User;
import com.orgo.service.CartService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/cart")
@CrossOrigin
public class CartController {

    private final CartService cartService;
    private final UserService userService;

    public CartController(CartService cartService, UserService userService) {
        this.cartService = cartService;
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<?> addToCart(
            @RequestBody Cart cart,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(java.util.Map.of("message", "Please log in with your customer account to add products to cart."));
        }

        if (cart == null) {
            return ResponseEntity.badRequest()
                    .body(java.util.Map.of("message", "Cart details are required."));
        }

        if (cart.getCustomerId() != null
                && !customer.getId().equals(cart.getCustomerId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(java.util.Map.of("message", "You cannot modify another customer's cart."));
        }

        // Never trust a customer ID supplied by the browser.
        cart.setCustomerId(customer.getId());
        Cart savedCart = cartService.saveCart(cart);
        return ResponseEntity.ok(savedCart);
    }

    // A customer may only retrieve their own cart rows.
    @GetMapping
    public ResponseEntity<?> getAllCarts(Authentication authentication) {
        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();
        return ResponseEntity.ok(cartService.getCartByCustomerId(customer.getId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getCartById(
            @PathVariable Long id,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        Cart cart = cartService.getCartById(id);
        if (cart == null || !customer.getId().equals(cart.getCustomerId())) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(cart);
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<?> getCartByCustomerId(
            @PathVariable Long customerId,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        if (!customer.getId().equals(customerId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(java.util.Map.of("message", "You cannot view another customer's cart."));
        }

        return ResponseEntity.ok(cartService.getCartByCustomerId(customer.getId()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateCart(
            @PathVariable Long id,
            @RequestBody Cart cart,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        Cart existing = cartService.getCartById(id);
        if (existing == null || !customer.getId().equals(existing.getCustomerId())) {
            return ResponseEntity.notFound().build();
        }

        if (cart == null || (cart.getCustomerId() != null
                && !customer.getId().equals(cart.getCustomerId()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(java.util.Map.of("message", "You cannot move a cart item to another customer's account."));
        }

        cart.setCustomerId(customer.getId());
        Cart updatedCart = cartService.updateCart(id, cart);
        return updatedCart != null
                ? ResponseEntity.ok(updatedCart)
                : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCart(
            @PathVariable Long id,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        Cart existing = cartService.getCartById(id);
        if (existing == null || !customer.getId().equals(existing.getCustomerId())) {
            return ResponseEntity.notFound().build();
        }

        cartService.deleteCart(id);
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
                .body(java.util.Map.of("message", "Please log in with your customer account to access your cart."));
    }
}
