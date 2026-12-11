package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.Order;
import com.orgo.repository.OrderRepository;

@Service
public class AdminReportService {

    private final OrderRepository orderRepository;

    public AdminReportService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    // Total number of orders, regardless of their current lifecycle status.
    public long getTotalOrders() {
        return orderRepository.count();
    }

    // Sales are recognized only after an order reaches DELIVERED.
    // This matches the Delivered Sales metric shown on the Admin Overview.
    public double getTotalSales() {
        List<Order> orders = orderRepository.findAll();

        double deliveredSales = 0.0;

        for (Order order : orders) {
            if ("DELIVERED".equalsIgnoreCase(order.getOrderStatus())
                    && order.getTotalAmount() != null) {
                deliveredSales += order.getTotalAmount();
            }
        }

        return deliveredSales;
    }

    // Total delivered orders
    public long getDeliveredOrders() {
        return orderRepository.findByOrderStatus("DELIVERED").size();
    }

    // Total placed orders
    public long getPlacedOrders() {
        return orderRepository.findByOrderStatus("PLACED").size();
    }

    // Total confirmed orders
    public long getConfirmedOrders() {
        return orderRepository.findByOrderStatus("CONFIRMED").size();
    }

    // Total shipped orders
    public long getShippedOrders() {
        return orderRepository.findByOrderStatus("SHIPPED").size();
    }

    // Additional lifecycle states used by the order workflow and Reports chart.
    public long getPackedOrders() {
        return orderRepository.findByOrderStatus("PACKED").size();
    }

    public long getOutForDeliveryOrders() {
        return orderRepository.findByOrderStatus("OUT_FOR_DELIVERY").size();
    }

    public long getCancelledOrders() {
        return orderRepository.findByOrderStatus("CANCELLED").size();
    }
}
