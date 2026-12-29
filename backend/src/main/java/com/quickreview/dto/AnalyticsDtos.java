package com.quickreview.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class AnalyticsDtos {
    public record SummaryMetrics(
            long totalQrScans,
            long uniqueSessions,
            long totalSubmissions,
            long aiDraftsGenerated,
            long copyEvents,
            long googleReviewClicks,
            boolean includesDemoData,
            String aiProviderMode
    ) {}

    public record DailySeriesPoint(
            String date,
            String label,
            long scans,
            long submissions,
            long drafts,
            long copies,
            long clicks
    ) {}

    public record BreakdownItem(
            String name,
            long count,
            double percentage,
            String color
    ) {}

    public record QrPerformanceItem(
            UUID qrCodeId,
            String label,
            String code,
            boolean enabled,
            long scans,
            long submissions,
            long clicks
    ) {}

    public record ActivityItem(
            UUID id,
            String eventType,
            String title,
            String detail,
            String languageCode,
            boolean isDemo,
            Instant createdAt
    ) {}

    public record AnalyticsDashboardResponse(
            int days,
            SummaryMetrics summary,
            List<DailySeriesPoint> dailySeries,
            List<BreakdownItem> languageBreakdown,
            List<BreakdownItem> engagementBreakdown,
            List<BreakdownItem> serviceBreakdown,
            List<QrPerformanceItem> qrPerformance,
            List<ActivityItem> recentActivity
    ) {}
}
