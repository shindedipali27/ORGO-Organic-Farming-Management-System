
package com.orgo.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.orgo.entity.Order;
import com.orgo.repository.OrderRepository;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private NotificationService notificationService;

    // =====================================================
    // SAVE ORDER
    // =====================================================

    public Order saveOrder(Order order) {

        if (order.getOrderDate() == null) {
            order.setOrderDate(LocalDateTime.now());
        }

        if (order.getOrderStatus() == null
                || order.getOrderStatus().isBlank()) {
            order.setOrderStatus("PLACED");
        }

        Order savedOrder = orderRepository.save(order);

        notificationService.orderPlaced(
                savedOrder.getCustomerId(),
                savedOrder.getId()
        );

        return savedOrder;
    }

    // =====================================================
    // GET ALL ORDERS
    // =====================================================

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    // =====================================================
    // GET ORDER BY ID
    // =====================================================

    public Order getOrderById(Long id) {
        return orderRepository.findById(id).orElse(null);
    }

    // =====================================================
    // GET ORDERS BY CUSTOMER
    // =====================================================

    public List<Order> getOrdersByCustomerId(Long customerId) {
        return orderRepository.findByCustomerId(customerId);
    }

    // =====================================================
    // UPDATE ORDER STATUS
    // =====================================================

    public Order updateOrderStatus(Long id, String status) {

        Order existingOrder =
                orderRepository.findById(id).orElse(null);

        if (existingOrder == null) {
            return null;
        }

        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException(
                    "Order status cannot be empty."
            );
        }

        // Capture old status BEFORE changing it
        String oldStatus = existingOrder.getOrderStatus();

        String normalizedOldStatus = oldStatus == null || oldStatus.isBlank()
                ? "PLACED"
                : oldStatus.trim().toUpperCase(Locale.ROOT).replace('-', '_').replace(' ', '_');
        String newStatus = OrderStatusRules.validateTransition(normalizedOldStatus, status);

        existingOrder.setOrderStatus(newStatus);

        Order updatedOrder = orderRepository.save(existingOrder);

        // Notify only when the status actually changes
        if (oldStatus == null
                || !newStatus.equalsIgnoreCase(oldStatus.trim())) {

            sendStatusNotification(updatedOrder, newStatus);
        }

        return updatedOrder;
    }

    // =====================================================
    // UPDATE COMPLETE ORDER
    // =====================================================

    public Order updateOrder(Long id, Order order) {

        Order existingOrder =
                orderRepository.findById(id).orElse(null);

        if (existingOrder == null) {
            return null;
        }

        // Capture old status before updating
        String oldStatus = existingOrder.getOrderStatus();

        existingOrder.setCustomerId(order.getCustomerId());
        existingOrder.setTotalAmount(order.getTotalAmount());
        // Customer-facing complete-order updates must not bypass the status workflow.
        // Status changes are handled only by the authorized status endpoint.
        existingOrder.setPaymentMethod(order.getPaymentMethod());
        existingOrder.setDeliveryAddress(order.getDeliveryAddress());

        Order updatedOrder = orderRepository.save(existingOrder);

        String newStatus = updatedOrder.getOrderStatus();

        if (newStatus != null
                && (oldStatus == null
                || !newStatus.trim().equalsIgnoreCase(oldStatus.trim()))) {

            sendStatusNotification(
                    updatedOrder,
                    newStatus.trim().toUpperCase(Locale.ROOT)
            );
        }

        return updatedOrder;
    }

    // =====================================================
    // SEND STATUS NOTIFICATION
    // =====================================================

    private void sendStatusNotification(
            Order order,
            String status) {

        Long customerId = order.getCustomerId();
        Long orderId = order.getId();

        if (customerId == null) {
            return;
        }

        switch (status) {

            case "CONFIRMED":
                notificationService.orderConfirmed(
                        customerId, orderId
                );
                break;

            case "PACKED":
                notificationService.orderPacked(
                        customerId, orderId
                );
                break;

            case "SHIPPED":
                notificationService.orderShipped(
                        customerId, orderId
                );
                break;

            case "OUT_FOR_DELIVERY":
                notificationService.orderOutForDelivery(customerId, orderId);
                break;

            case "DELIVERED":
                notificationService.orderDelivered(
                        customerId, orderId
                );
                break;

            case "CANCELLED":
                notificationService.orderCancelled(customerId, orderId);
                break;

            default:
                // No status notification for other statuses
                break;
        }
    }

    // =====================================================
    // DELETE ORDER
    // =====================================================

    public boolean deleteOrder(Long id) {

        if (!orderRepository.existsById(id)) {
            return false;
        }

        orderRepository.deleteById(id);

        return true;
    }
}
