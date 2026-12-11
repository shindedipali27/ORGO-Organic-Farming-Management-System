package com.orgo.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Farmer;
import com.orgo.entity.OrderItem;
import com.orgo.entity.User;
import com.orgo.service.OrderItemService;
import com.orgo.service.OrderService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/order-items")
@CrossOrigin
public class OrderItemController {

    private final OrderItemService orderItemService;
    private final UserService userService;
    private final OrderService orderService;

    public OrderItemController(
            OrderItemService orderItemService,
            UserService userService,
            OrderService orderService) {

        this.orderItemService = orderItemService;
        this.userService = userService;
        this.orderService = orderService;
    }

    // CREATE ORDER ITEM
    @PostMapping
    public ResponseEntity<OrderItem> createOrderItem(
            @RequestBody OrderItem orderItem) {

        return ResponseEntity.ok(
                orderItemService.saveOrderItem(orderItem)
        );
    }

    // GET ALL ORDER ITEMS
    @GetMapping
    public ResponseEntity<List<OrderItem>> getAllOrderItems() {

        return ResponseEntity.ok(
                orderItemService.getAllOrderItems()
        );
    }

    // GET ORDER ITEM BY ID
    @GetMapping("/{id}")
    public ResponseEntity<OrderItem> getOrderItemById(
            @PathVariable Long id) {

        OrderItem orderItem =
                orderItemService.getOrderItemById(id);

        if (orderItem != null) {
            return ResponseEntity.ok(orderItem);
        }

        return ResponseEntity.notFound().build();
    }

    // GET ITEMS BY ORDER ID
    @GetMapping("/order/{orderId}")
    public ResponseEntity<List<OrderItem>> getOrderItemsByOrderId(
            @PathVariable Long orderId) {

        return ResponseEntity.ok(
                orderItemService.getOrderItemsByOrderId(orderId)
        );
    }

    // GET AUTHENTICATED FARMER PROFILE
    private Farmer getAuthenticatedFarmer(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            return null;
        }

        String username = authentication.getName();

        User user = userService.findByUsername(username);

        if (user == null) {
            user = userService.findByEmail(username);
        }

        if (user == null
                || !"FARMER".equalsIgnoreCase(user.getRole())) {
            return null;
        }

        return userService.getFarmerProfile(user.getId());
    }

    // FARMER INCOMING ORDER ITEMS
    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<?> getOrderItemsByFarmerId(
            @PathVariable Long farmerId,
            Authentication authentication) {

        Farmer farmer =
                getAuthenticatedFarmer(authentication);

        if (farmer == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied: Farmer account required.");
        }

        if (farmer.getId() == null
                || !farmer.getId().equals(farmerId)) {

            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied: You can view only your own order items.");
        }

        return ResponseEntity.ok(
                orderItemService.getOrderItemsByFarmerId(
                        farmer.getId()
                )
        );
    }

    // UPDATE ORDER STATUS FROM THE AUTHENTICATED FARMER DASHBOARD.
    // The current schema stores status on the order itself, so only allow
    // updates when every item in that order belongs to this farmer.
    @PutMapping("/farmer/{farmerId}/order/{orderId}/status")
    public ResponseEntity<?> updateFarmerOrderStatus(
            @PathVariable Long farmerId,
            @PathVariable Long orderId,
            @RequestParam String status,
            Authentication authentication) {

        Farmer farmer = getAuthenticatedFarmer(authentication);
        if (farmer == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied: Farmer account required.");
        }
        if (farmer.getId() == null || !farmer.getId().equals(farmerId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied: You can update only your own orders.");
        }

        List<OrderItem> allItems = orderItemService.getOrderItemsByOrderId(orderId);
        if (allItems == null || allItems.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("No items were found for this order.");
        }

        List<OrderItem> farmerItems = orderItemService.getOrderItemsByFarmerId(farmerId)
                .stream()
                .filter(item -> orderId.equals(item.getOrderId()))
                .toList();

        if (farmerItems.isEmpty()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("This order does not contain any of your products.");
        }
        if (farmerItems.size() != allItems.size()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("This order contains products from multiple farmers. Order-level status cannot safely be changed until per-item status tracking is added.");
        }

        try {
            var updated = orderService.updateOrderStatus(orderId, status);
            if (updated == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Order not found.");
            }
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    // FARMER EARNINGS
    @GetMapping("/farmer/{farmerId}/earnings")
    public ResponseEntity<?> getFarmerEarnings(
            @PathVariable Long farmerId,
            Authentication authentication) {

        Farmer farmer =
                getAuthenticatedFarmer(authentication);

        if (farmer == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied: Farmer account required.");
        }

        if (farmer.getId() == null
                || !farmer.getId().equals(farmerId)) {

            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied: You can view only your own earnings.");
        }

        return ResponseEntity.ok(
                orderItemService.getFarmerEarnings(
                        farmer.getId()
                )
        );
    }

    // UPDATE ORDER ITEM
    @PutMapping("/{id}")
    public ResponseEntity<OrderItem> updateOrderItem(
            @PathVariable Long id,
            @RequestBody OrderItem orderItem) {

        OrderItem updatedOrderItem =
                orderItemService.updateOrderItem(id, orderItem);

        if (updatedOrderItem != null) {
            return ResponseEntity.ok(updatedOrderItem);
        }

        return ResponseEntity.notFound().build();
    }

    // DELETE ORDER ITEM
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrderItem(
            @PathVariable Long id) {

        boolean deleted =
                orderItemService.deleteOrderItem(id);

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}