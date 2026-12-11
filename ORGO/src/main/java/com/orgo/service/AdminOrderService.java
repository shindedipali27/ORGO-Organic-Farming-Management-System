package com.orgo.service;

import java.util.List;
import org.springframework.stereotype.Service;

import com.orgo.entity.Order;
import com.orgo.repository.OrderRepository;

@Service
public class AdminOrderService {

    private final OrderRepository orderRepository;
    private final NotificationService notificationService;

    public AdminOrderService(
            OrderRepository orderRepository,
            NotificationService notificationService) {

        this.orderRepository = orderRepository;
        this.notificationService = notificationService;
    }

    // Get all orders
    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    // Get order by ID
    public Order getOrderById(Long id) {
        return orderRepository.findById(id).orElse(null);
    }

    // Get orders by status
    public List<Order> getOrdersByStatus(String orderStatus) {
        return orderRepository.findByOrderStatus(orderStatus);
    }

    // Update order status and create notification
    public Order updateOrderStatus(Long id, String orderStatus) {

        Order existingOrder =
                orderRepository.findById(id).orElse(null);

        if (existingOrder == null) {
            return null;
        }

        String oldStatus = existingOrder.getOrderStatus();

        String newStatus = OrderStatusRules.validateTransition(oldStatus, orderStatus);

        // Update order status
        existingOrder.setOrderStatus(newStatus);

        Order updatedOrder =
                orderRepository.save(existingOrder);

        // Send notification only when status changes
        if (oldStatus == null ||
                !newStatus.equalsIgnoreCase(oldStatus)) {

            Long customerId = updatedOrder.getCustomerId();
            Long orderId = updatedOrder.getId();

            if (customerId != null) {

                switch (newStatus) {

                    case "CONFIRMED":
                        notificationService.orderConfirmed(
                                customerId, orderId);
                        break;

                    case "PACKED":
                        notificationService.orderPacked(
                                customerId, orderId);
                        break;

                    case "SHIPPED":
                        notificationService.orderShipped(
                                customerId, orderId);
                        break;

                    case "OUT_FOR_DELIVERY":
                        notificationService.orderOutForDelivery(customerId, orderId);
                        break;

                    case "DELIVERED":
                        notificationService.orderDelivered(
                                customerId, orderId);
                        break;

                    case "CANCELLED":
                        notificationService.orderCancelled(customerId, orderId);
                        break;

                    default:
                        break;
                }
            }
        }

        return updatedOrder;
    }

    // Delete order
    public boolean deleteOrder(Long id) {

        if (!orderRepository.existsById(id)) {
            return false;
        }

        orderRepository.deleteById(id);
        return true;
    }
}