package com.orgo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Checkout;
import com.orgo.entity.Customer;
import com.orgo.entity.User;
import com.orgo.service.CheckoutService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/checkouts")
@CrossOrigin
public class CheckoutController {

    @Autowired
    private CheckoutService checkoutService;

    @Autowired
    private UserService userService;

    @PostMapping
    public ResponseEntity<?> createCheckout(
            @RequestBody Checkout checkout,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        if (checkout == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Checkout details are required."));
        }
        if (checkout.getCustomerId() != null
                && !customer.getId().equals(checkout.getCustomerId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You cannot checkout for another customer's account."));
        }

        checkout.setCustomerId(customer.getId());
        Checkout savedCheckout = checkoutService.createCheckout(checkout);
        return ResponseEntity.ok(savedCheckout);
    }

    // Administrative listing remains protected by SecurityConfig.
    @GetMapping
    public ResponseEntity<List<Checkout>> getAllCheckouts() {
        return ResponseEntity.ok(checkoutService.getAllCheckouts());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Checkout> getCheckoutById(@PathVariable Long id) {
        Checkout checkout = checkoutService.getCheckoutById(id);
        return checkout != null ? ResponseEntity.ok(checkout) : ResponseEntity.notFound().build();
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<?> getByCustomerId(
            @PathVariable Long customerId,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();
        if (!customer.getId().equals(customerId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You cannot view another customer's checkout records."));
        }
        return ResponseEntity.ok(checkoutService.getByCustomerId(customer.getId()));
    }

    @GetMapping("/payment-status/{paymentStatus}")
    public ResponseEntity<List<Checkout>> getByPaymentStatus(@PathVariable String paymentStatus) {
        return ResponseEntity.ok(checkoutService.getByPaymentStatus(paymentStatus));
    }

    @GetMapping("/order-status/{orderStatus}")
    public ResponseEntity<List<Checkout>> getByOrderStatus(@PathVariable String orderStatus) {
        return ResponseEntity.ok(checkoutService.getByOrderStatus(orderStatus));
    }

    @PutMapping("/{id}/payment-status")
    public ResponseEntity<Checkout> updatePaymentStatus(
            @PathVariable Long id,
            @RequestParam String paymentStatus) {
        Checkout checkout = checkoutService.updatePaymentStatus(id, paymentStatus);
        return checkout != null ? ResponseEntity.ok(checkout) : ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}/order-status")
    public ResponseEntity<Checkout> updateOrderStatus(
            @PathVariable Long id,
            @RequestParam String orderStatus) {
        Checkout checkout = checkoutService.updateOrderStatus(id, orderStatus);
        return checkout != null ? ResponseEntity.ok(checkout) : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCheckout(@PathVariable Long id) {
        return checkoutService.deleteCheckout(id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    private Customer getAuthenticatedCustomer(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))
                || authentication.getAuthorities().stream()
                    .noneMatch(a -> "ROLE_CUSTOMER".equals(a.getAuthority()))) {
            return null;
        }
        User user = userService.findByUsername(authentication.getName());
        if (user == null) user = userService.findByEmail(authentication.getName());
        if (user == null) return null;
        return userService.getCustomerProfile(user.getId());
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("message", "Please log in with your customer account to continue checkout."));
    }
}
