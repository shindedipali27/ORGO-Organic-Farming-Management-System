package com.orgo.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.orgo.service.AdminReportService;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/reports")
public class AdminReportController {

    private final AdminReportService adminReportService;

    public AdminReportController(AdminReportService adminReportService) {
        this.adminReportService = adminReportService;
    }

    // Admin sales and order report
    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getReportSummary() {

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("totalOrders",
                adminReportService.getTotalOrders());

        report.put("totalSales",
                adminReportService.getTotalSales());

        report.put("placedOrders",
                adminReportService.getPlacedOrders());

        report.put("confirmedOrders",
                adminReportService.getConfirmedOrders());

        report.put("shippedOrders",
                adminReportService.getShippedOrders());

        report.put("packedOrders",
                adminReportService.getPackedOrders());

        report.put("outForDeliveryOrders",
                adminReportService.getOutForDeliveryOrders());

        report.put("cancelledOrders",
                adminReportService.getCancelledOrders());

        report.put("deliveredOrders",
                adminReportService.getDeliveredOrders());

        return ResponseEntity.ok(report);
    }
}