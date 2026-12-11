package com.orgo.service;

import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Shared order-status validation used by Admin and Farmer order workflows. */
public final class OrderStatusRules {

    private static final Set<String> ALL_STATUSES = Set.of(
            "PLACED", "CONFIRMED", "PACKED", "SHIPPED",
            "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"
    );

    private static final Map<String, Set<String>> NEXT_STATUSES = Map.of(
            "PLACED", Set.of("CONFIRMED", "CANCELLED"),
            "CONFIRMED", Set.of("PACKED", "CANCELLED"),
            "PACKED", Set.of("SHIPPED", "CANCELLED"),
            "SHIPPED", Set.of("OUT_FOR_DELIVERY"),
            "OUT_FOR_DELIVERY", Set.of("DELIVERED"),
            "DELIVERED", Set.of(),
            "CANCELLED", Set.of()
    );

    private OrderStatusRules() { }

    public static String normalize(String status) {
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Order status cannot be empty.");
        }
        String normalized = status.trim().toUpperCase(Locale.ROOT)
                .replace('-', '_').replace(' ', '_');
        if (!ALL_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException(
                    "Unsupported order status: " + normalized
                    + ". Allowed statuses: PLACED, CONFIRMED, PACKED, SHIPPED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED."
            );
        }
        return normalized;
    }

    public static String validateTransition(String currentStatus, String requestedStatus) {
        String next = normalize(requestedStatus);
        String current = (currentStatus == null || currentStatus.isBlank())
                ? "PLACED" : normalize(currentStatus);

        if (current.equals(next)) {
            return next;
        }

        if (!NEXT_STATUSES.getOrDefault(current, Set.of()).contains(next)) {
            throw new IllegalArgumentException(
                    "Invalid order status transition: " + current + " → " + next
                    + ". Orders must move forward through the delivery process; delivered or cancelled orders are closed."
            );
        }
        return next;
    }

    public static Set<String> nextStatuses(String currentStatus) {
        String current = (currentStatus == null || currentStatus.isBlank())
                ? "PLACED" : normalize(currentStatus);
        return NEXT_STATUSES.getOrDefault(current, Set.of());
    }
}
