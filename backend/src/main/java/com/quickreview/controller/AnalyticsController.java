package com.quickreview.controller;

import com.quickreview.dto.AnalyticsDtos.AnalyticsDashboardResponse;
import com.quickreview.service.AnalyticsService;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/businesses/{businessId}")
    public AnalyticsDashboardResponse getDashboard(
            @PathVariable UUID businessId,
            @RequestParam(defaultValue = "14") int days
    ) {
        return analyticsService.getDashboard(businessId, days);
    }
}
