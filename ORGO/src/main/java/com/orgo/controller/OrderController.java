package com.orgo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Customer;
import com.orgo.entity.Order;
import com.orgo.entity.User;
import com.orgo.service.OrderService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin
public class OrderController {

    private final OrderService orderService;
    private final UserService userService;

    public OrderController(OrderService orderService, UserService userService) {
        this.orderService = orderService;
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<?> createOrder(
            @RequestBody Order order,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        if (order == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Order details are required."));
        }
        if (order.getCustomerId() != null
                && !customer.getId().equals(order.getCustomerId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You cannot create an order for another customer's account."));
        }

        order.setCustomerId(customer.getId());
        Order savedOrder = orderService.saveOrder(order);
        return ResponseEntity.ok(savedOrder);
    }

    @GetMapping
    public ResponseEntity<List<Order>> getAllOrders() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getOrderById(
            @PathVariable Long id,
            Authentication authentication) {

        Order order = orderService.getOrderById(id);
        if (order == null) return ResponseEntity.notFound().build();

        if (hasRole(authentication, "CUSTOMER")) {
            Customer customer = getAuthenticatedCustomer(authentication);
            if (customer == null || !customer.getId().equals(order.getCustomerId())) {
                return ResponseEntity.notFound().build();
            }
        }
        return ResponseEntity.ok(order);
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<?> getOrdersByCustomerId(
            @PathVariable Long customerId,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();
        if (!customer.getId().equals(customerId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You cannot view another customer's orders."));
        }
        return ResponseEntity.ok(orderService.getOrdersByCustomerId(customer.getId()));
    }

    // Farmer/Admin status changes remain protected by SecurityConfig.
    @PutMapping("/{id}/status")
    public ResponseEntity<Order> updateOrderStatus(
            @PathVariable Long id,
            @RequestParam String status) {

        if (status == null || status.isBlank()) return ResponseEntity.badRequest().build();
        try {
            Order updatedOrder = orderService.updateOrderStatus(id, status);
            return updatedOrder != null ? ResponseEntity.ok(updatedOrder) : ResponseEntity.notFound().build();
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(null);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateOrder(
            @PathVariable Long id,
            @RequestBody Order order,
            Authentication authentication) {

        Customer customer = getAuthenticatedCustomer(authentication);
        if (customer == null) return forbidden();

        Order existing = orderService.getOrderById(id);
        if (existing == null || !customer.getId().equals(existing.getCustomerId())) {
            return ResponseEntity.notFound().build();
        }
        if (order == null || (order.getCustomerId() != null
                && !customer.getId().equals(order.getCustomerId()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "You cannot change the owner of an order."));
        }

        order.setCustomerId(customer.getId());
        Order updatedOrder = orderService.updateOrder(id, order);
        return updatedOrder != null ? ResponseEntity.ok(updatedOrder) : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrder(@PathVariable Long id) {
        return orderService.deleteOrder(id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    private boolean hasRole(Authentication authentication, String role) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> ("ROLE_" + role).equals(authority.getAuthority()));
    }

    private Customer getAuthenticatedCustomer(Authentication authentication) {
        if (!hasRole(authentication, "CUSTOMER")
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            return null;
        }
        User user = userService.findByUsername(authentication.getName());
        if (user == null) user = userService.findByEmail(authentication.getName());
        if (user == null) return null;
        return userService.getCustomerProfile(user.getId());
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("message", "Please log in with your customer account to continue."));
    }
}
