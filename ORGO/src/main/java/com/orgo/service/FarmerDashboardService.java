package com.orgo.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.TreeMap;

import org.springframework.stereotype.Service;

import com.orgo.entity.OrderItem;
import com.orgo.repository.CropRepository;
import com.orgo.repository.OrderItemRepository;
import com.orgo.repository.ProductRepository;

@Service
public class FarmerDashboardService {

    private final CropRepository cropRepository;

    private final ProductRepository productRepository;

    private final OrderItemRepository orderItemRepository;

    public FarmerDashboardService(
            CropRepository cropRepository,
            ProductRepository productRepository,
            OrderItemRepository orderItemRepository) {

        this.cropRepository = cropRepository;
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
    }

    // GET FARMER DASHBOARD SUMMARY
    public Map<String, Object> getDashboardSummary(
            Long farmerId) {

        Map<String, Object> summary = new HashMap<>();

        // 1. TOTAL CROPS
        // Count crops belonging to all farms of this farmer.
        long totalCrops =
                cropRepository
                        .findByFarmFarmerId(farmerId)
                        .size();

        // 2. TOTAL PRODUCTS
        long totalProducts =
                productRepository
                        .findByFarmerId(farmerId)
                        .size();

        // 3. GET ORDER ITEMS FOR THIS FARMER
        List<OrderItem> farmerOrderItems =
                orderItemRepository
                        .findByProductFarmerId(farmerId);

        // 4. TOTAL UNIQUE ORDERS
        // Multiple items can belong to the same order.
        long totalOrders =
                farmerOrderItems.stream()
                        .map(OrderItem::getOrderId)
                        .filter(Objects::nonNull)
                        .distinct()
                        .count();

        // 5. EARNINGS: count delivered orders only.
        double totalEarnings = getDeliveredItems(farmerId,
                LocalDateTime.of(2000, 1, 1, 0, 0),
                LocalDateTime.now().plusDays(1)).stream()
                .filter(item -> item.getQuantity() != null && item.getPrice() != null)
                .mapToDouble(item -> item.getQuantity() * item.getPrice())
                .sum();

        // 6. BUILD DASHBOARD RESPONSE
        summary.put("totalCrops", totalCrops);

        summary.put("totalProducts", totalProducts);

        summary.put("totalOrders", totalOrders);

        summary.put("totalEarnings", totalEarnings);

        return summary;
    }

    public Map<String, Object> getSalesSeries(Long farmerId, String range) {
        LocalDate today = LocalDate.now();
        LocalDateTime start;
        LocalDateTime end = today.plusDays(1).atStartOfDay();
        boolean monthly;
        if ("month".equalsIgnoreCase(range)) {
            start = today.minusDays(29).atStartOfDay();
            monthly = false;
        } else if ("year".equalsIgnoreCase(range)) {
            start = today.withDayOfMonth(1).minusMonths(11).atStartOfDay();
            monthly = true;
        } else {
            start = today.minusDays(6).atStartOfDay();
            monthly = false;
        }
        List<Object[]> rows = orderItemRepository.findDeliveredSalesRows(farmerId, start, end);
        Map<String, Double> grouped = new TreeMap<>();
        DateTimeFormatter formatter = monthly
                ? DateTimeFormatter.ofPattern("yyyy-MM")
                : DateTimeFormatter.ISO_LOCAL_DATE;
        for (Object[] row : rows) {
            if (row[0] == null || row[1] == null || row[2] == null) continue;
            LocalDateTime orderDate = (LocalDateTime) row[0];
            double amount = ((Number) row[1]).doubleValue() * ((Number) row[2]).doubleValue();
            String key = monthly
                    ? YearMonth.from(orderDate).toString()
                    : orderDate.toLocalDate().format(formatter);
            grouped.merge(key, amount, Double::sum);
        }
        // Include empty dates/months so the chart has a continuous timeline.
        if (monthly) {
            YearMonth cursor = YearMonth.from(start);
            YearMonth last = YearMonth.from(today);
            while (!cursor.isAfter(last)) {
                grouped.putIfAbsent(cursor.toString(), 0.0);
                cursor = cursor.plusMonths(1);
            }
        } else {
            LocalDate cursor = start.toLocalDate();
            while (!cursor.isAfter(today)) {
                grouped.putIfAbsent(cursor.format(formatter), 0.0);
                cursor = cursor.plusDays(1);
            }
        }
        Map<String, Object> result = new HashMap<>();
        result.put("range", monthly ? "year" : ("month".equalsIgnoreCase(range) ? "month" : "week"));
        result.put("labels", new java.util.ArrayList<>(grouped.keySet()));
        result.put("values", new java.util.ArrayList<>(grouped.values()));
        result.put("total", grouped.values().stream().mapToDouble(Double::doubleValue).sum());
        return result;
    }

    private List<OrderItem> getDeliveredItems(Long farmerId, LocalDateTime start, LocalDateTime end) {
        return orderItemRepository.findDeliveredItemsForFarmerBetween(farmerId, start, end);
    }
}