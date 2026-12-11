
package com.orgo.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.orgo.entity.Order;
import com.orgo.entity.OrderItem;
import com.orgo.repository.OrderItemRepository;
import com.orgo.repository.OrderRepository;

@Service
public class OrderItemService {

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private OrderRepository orderRepository;

    public OrderItem saveOrderItem(OrderItem orderItem) {
        return orderItemRepository.save(orderItem);
    }

    public List<OrderItem> getAllOrderItems() {
        return orderItemRepository.findAll();
    }

    public OrderItem getOrderItemById(Long id) {
        return orderItemRepository.findById(id).orElse(null);
    }

    public List<OrderItem> getOrderItemsByOrderId(Long orderId) {
        return orderItemRepository.findByOrderId(orderId);
    }

    // Get order items belonging to a farmer's products
    public List<OrderItem> getOrderItemsByFarmerId(Long farmerId) {

        System.out.println("========== FARMER ORDERS DEBUG ==========");
        System.out.println("Requested Farmer ID: " + farmerId);

        List<OrderItem> items =
                orderItemRepository.findByProductFarmerId(farmerId);

        System.out.println("Order items found: " + items.size());

        for (OrderItem item : items) {

            System.out.println(
                    "OrderItem ID: " + item.getId()
                    + ", Order ID: " + item.getOrderId()
                    + ", Product ID: "
                    + (item.getProduct() != null
                        ? item.getProduct().getId()
                        : null)
                    + ", Quantity: " + item.getQuantity()
                    + ", Price: " + item.getPrice()
            );
        }

        System.out.println("=========================================");

        return items;
    }

    // Calculate earnings from delivered orders only
    public double getFarmerEarnings(Long farmerId) {

        List<Order> deliveredOrders =
                orderRepository.findByOrderStatus("DELIVERED");

        List<Long> orderIds = deliveredOrders.stream()
                .map(Order::getId)
                .toList();

        if (orderIds.isEmpty()) {
            return 0.0;
        }

        List<OrderItem> farmerOrderItems =
                orderItemRepository
                        .findByProductFarmerIdAndOrderIdIn(
                                farmerId, orderIds
                        );

        double total = 0.0;

        for (OrderItem item : farmerOrderItems) {

            if (item.getQuantity() != null
                    && item.getPrice() != null) {

                total += item.getQuantity() * item.getPrice();
            }
        }

        return total;
    }

    public OrderItem updateOrderItem(Long id, OrderItem orderItem) {

        OrderItem existingOrderItem =
                orderItemRepository.findById(id).orElse(null);

        if (existingOrderItem == null) {
            return null;
        }

        existingOrderItem.setOrderId(orderItem.getOrderId());
        existingOrderItem.setProduct(orderItem.getProduct());
        existingOrderItem.setQuantity(orderItem.getQuantity());
        existingOrderItem.setPrice(orderItem.getPrice());

        return orderItemRepository.save(existingOrderItem);
    }

    public boolean deleteOrderItem(Long id) {

        if (!orderItemRepository.existsById(id)) {
            return false;
        }

        orderItemRepository.deleteById(id);
        return true;
    }
}
