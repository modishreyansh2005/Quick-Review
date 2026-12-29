package com.quickreview.controller;

import com.quickreview.service.AiReviewService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final AiReviewService aiReviewService;

    public HealthController(AiReviewService aiReviewService) {
        this.aiReviewService = aiReviewService;
    }

    @GetMapping
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "service", "quick-review-backend",
                "aiProviderMode", aiReviewService.getProviderMode(),
                "timestamp", Instant.now().toString()
        );
    }
}
