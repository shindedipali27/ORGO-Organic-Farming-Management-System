package com.orgo.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.orgo.entity.Order;
import com.orgo.repository.CustomerRepository;
import com.orgo.repository.FarmerRepository;
import com.orgo.repository.OrderRepository;
import com.orgo.repository.ProductRepository;

@Service
public class AdminDashboardService {

    private final FarmerRepository farmerRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    public AdminDashboardService(
            FarmerRepository farmerRepository,
            CustomerRepository customerRepository,
            ProductRepository productRepository,
            OrderRepository orderRepository) {

        this.farmerRepository = farmerRepository;
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    public Map<String, Object> getDashboardSummary() {

        Map<String, Object> summary = new HashMap<>();

        // Basic counts
        summary.put("totalFarmers", farmerRepository.findAll().stream()
                .filter(farmer -> farmer.getStatus() == null
                        || !"DELETED".equalsIgnoreCase(farmer.getStatus().trim()))
                .count());
        summary.put("totalCustomers", customerRepository.count());
        summary.put("totalProducts", productRepository.count());
        summary.put("totalOrders", orderRepository.count());

        // Sales are counted only after an order is delivered.
        // Pending, in-transit and cancelled orders are not treated as completed sales.
        List<Order> orders = orderRepository.findAll();
        double deliveredSales = 0.0;

        for (Order order : orders) {
            if ("DELIVERED".equalsIgnoreCase(order.getOrderStatus())
                    && order.getTotalAmount() != null) {
                deliveredSales += order.getTotalAmount();
            }
        }

        // Keep totalSales as a backwards-compatible response key for existing UI code.
        summary.put("deliveredSales", deliveredSales);
        summary.put("totalSales", deliveredSales);

        // Counts include every lifecycle status so the dashboard reconciles to total orders.
        summary.put("placedOrders", (long) orderRepository.findByOrderStatus("PLACED").size());
        summary.put("confirmedOrders", (long) orderRepository.findByOrderStatus("CONFIRMED").size());
        summary.put("packedOrders", (long) orderRepository.findByOrderStatus("PACKED").size());
        summary.put("shippedOrders", (long) orderRepository.findByOrderStatus("SHIPPED").size());
        summary.put("outForDeliveryOrders", (long) orderRepository.findByOrderStatus("OUT_FOR_DELIVERY").size());
        summary.put("deliveredOrders", (long) orderRepository.findByOrderStatus("DELIVERED").size());
        summary.put("cancelledOrders", (long) orderRepository.findByOrderStatus("CANCELLED").size());

        return summary;
    }
}