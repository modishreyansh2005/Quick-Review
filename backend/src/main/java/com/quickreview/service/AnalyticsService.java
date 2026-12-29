package com.quickreview.service;

import com.quickreview.dto.AnalyticsDtos.*;
import com.quickreview.entity.*;
import com.quickreview.repository.*;
import com.quickreview.security.CurrentTenant;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class AnalyticsService {

    private static final DateTimeFormatter LABEL_FMT = DateTimeFormatter.ofPattern("MMM d");

    private final BusinessManagementService businessService;
    private final AnalyticsEventRepository analyticsEventRepository;
    private final CustomerSessionRepository sessionRepository;
    private final CustomerFeedbackRepository feedbackRepository;
    private final AiDraftRepository aiDraftRepository;
    private final ReviewClickRepository reviewClickRepository;
    private final QrCodeRepository qrCodeRepository;
    private final BusinessServiceRepository businessServiceRepository;
    private final AiReviewService aiReviewService;
    private final CurrentTenant currentTenant;

    public AnalyticsService(
            BusinessManagementService businessService,
            AnalyticsEventRepository analyticsEventRepository,
            CustomerSessionRepository sessionRepository,
            CustomerFeedbackRepository feedbackRepository,
            AiDraftRepository aiDraftRepository,
            ReviewClickRepository reviewClickRepository,
            QrCodeRepository qrCodeRepository,
            BusinessServiceRepository businessServiceRepository,
            AiReviewService aiReviewService,
            CurrentTenant currentTenant
    ) {
        this.businessService = businessService;
        this.analyticsEventRepository = analyticsEventRepository;
        this.sessionRepository = sessionRepository;
        this.feedbackRepository = feedbackRepository;
        this.aiDraftRepository = aiDraftRepository;
        this.reviewClickRepository = reviewClickRepository;
        this.qrCodeRepository = qrCodeRepository;
        this.businessServiceRepository = businessServiceRepository;
        this.aiReviewService = aiReviewService;
        this.currentTenant = currentTenant;
    }

    public AnalyticsDashboardResponse getDashboard(UUID businessId, int days) {
        int clampedDays = Math.max(1, Math.min(days, 90));
        Business biz = businessService.requireBusiness(businessId);
        UUID tenantId = currentTenant.get().tenantId();
        Instant since = Instant.now().minus(clampedDays, ChronoUnit.DAYS);

        List<AnalyticsEvent> events = analyticsEventRepository
                .findAllByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqualOrderByCreatedAtDesc(biz.getId(), tenantId, since);
        List<CustomerFeedback> feedbacks = feedbackRepository
                .findAllByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqualOrderByCreatedAtDesc(biz.getId(), tenantId, since);
        List<QrCode> qrCodes = qrCodeRepository
                .findAllByBusinessIdAndTenantIdOrderByCreatedAtDesc(biz.getId(), tenantId);
        List<BusinessService> services = businessServiceRepository
                .findAllByBusinessIdAndTenantIdOrderByDisplayOrderAscCreatedAtAsc(biz.getId(), tenantId);

        long scans = countType(events, "QR_SCAN");
        long submissions = countType(events, "FEEDBACK_SUBMITTED");
        long drafts = countType(events, "AI_DRAFT_GENERATED");
        long copies = countType(events, "COPY_EVENT");
        long clicks = countType(events, "REVIEW_CLICK");
        long uniqueSessions = sessionRepository.countByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqual(biz.getId(), tenantId, since);
        boolean includesDemo = events.stream().anyMatch(AnalyticsEvent::isDemo) || biz.isDemo();

        // Build daily series bucket map
        Map<LocalDate, long[]> buckets = new LinkedHashMap<>();
        int chartDays = Math.min(clampedDays, 30);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        for (int i = chartDays - 1; i >= 0; i--) {
            buckets.put(today.minusDays(i), new long[5]); // scans, submissions, drafts, copies, clicks
        }
        for (AnalyticsEvent ev : events) {
            LocalDate d = ev.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate();
            long[] arr = buckets.get(d);
            if (arr == null) continue;
            switch (ev.getEventType()) {
                case "QR_SCAN" -> arr[0]++;
                case "FEEDBACK_SUBMITTED" -> arr[1]++;
                case "AI_DRAFT_GENERATED" -> arr[2]++;
                case "COPY_EVENT" -> arr[3]++;
                case "REVIEW_CLICK" -> arr[4]++;
                default -> {}
            }
        }
        List<DailySeriesPoint> dailySeries = new ArrayList<>();
        buckets.forEach((date, arr) -> dailySeries.add(new DailySeriesPoint(
                date.toString(), date.format(LABEL_FMT), arr[0], arr[1], arr[2], arr[3], arr[4]
        )));

        // Language breakdown
        Map<String, Long> langCounts = new LinkedHashMap<>();
        langCounts.put("en", 0L);
        langCounts.put("hi", 0L);
        langCounts.put("gu", 0L);
        for (CustomerFeedback fb : feedbacks) {
            String key = fb.getLanguageCode() != null ? fb.getLanguageCode().toLowerCase() : "en";
            langCounts.merge(key, 1L, Long::sum);
        }
        long totalFb = Math.max(1, feedbacks.size());
        List<BreakdownItem> languageBreakdown = List.of(
                new BreakdownItem("English", langCounts.getOrDefault("en", 0L), round1(langCounts.getOrDefault("en", 0L) * 100.0 / totalFb), "#4285F4"),
                new BreakdownItem("हिन्दी (Hindi)", langCounts.getOrDefault("hi", 0L), round1(langCounts.getOrDefault("hi", 0L) * 100.0 / totalFb), "#F97316"),
                new BreakdownItem("ગુજરાતી (Gujarati)", langCounts.getOrDefault("gu", 0L), round1(langCounts.getOrDefault("gu", 0L) * 100.0 / totalFb), "#34A853")
        );

        // Engagement donut breakdown
        long totalEng = Math.max(1, scans + submissions + drafts + copies + clicks);
        List<BreakdownItem> engagementBreakdown = List.of(
                new BreakdownItem("QR Scans", scans, round1(scans * 100.0 / totalEng), "#F5B400"),
                new BreakdownItem("Feedback", submissions, round1(submissions * 100.0 / totalEng), "#4285F4"),
                new BreakdownItem("AI Drafts", drafts, round1(drafts * 100.0 / totalEng), "#6366F1"),
                new BreakdownItem("Copied", copies, round1(copies * 100.0 / totalEng), "#F97316"),
                new BreakdownItem("Google Clicks", clicks, round1(clicks * 100.0 / totalEng), "#34A853")
        );

        // Service breakdown
        Map<UUID, String> serviceNames = new HashMap<>();
        services.forEach(s -> serviceNames.put(s.getId(), s.getName()));
        Map<String, Long> serviceCounts = new LinkedHashMap<>();
        for (CustomerFeedback fb : feedbacks) {
            String sName = fb.getServiceId() != null ? serviceNames.getOrDefault(fb.getServiceId(), "General Visit") : "General Visit";
            serviceCounts.merge(sName, 1L, Long::sum);
        }
        String[] palette = {"#4285F4", "#F5B400", "#34A853", "#F97316", "#6366F1", "#EC4899"};
        List<BreakdownItem> serviceBreakdown = new ArrayList<>();
        int idx = 0;
        for (var entry : serviceCounts.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .limit(6).toList()) {
            serviceBreakdown.add(new BreakdownItem(
                    entry.getKey(), entry.getValue(),
                    round1(entry.getValue() * 100.0 / totalFb),
                    palette[idx++ % palette.length]
            ));
        }

        // QR Performance
        Map<UUID, long[]> qrStats = new HashMap<>();
        for (AnalyticsEvent ev : events) {
            if (ev.getQrCodeId() == null) continue;
            long[] arr = qrStats.computeIfAbsent(ev.getQrCodeId(), k -> new long[3]);
            switch (ev.getEventType()) {
                case "QR_SCAN" -> arr[0]++;
                case "FEEDBACK_SUBMITTED" -> arr[1]++;
                case "REVIEW_CLICK" -> arr[2]++;
                default -> {}
            }
        }
        List<QrPerformanceItem> qrPerformance = qrCodes.stream()
                .map(qr -> {
                    long[] arr = qrStats.getOrDefault(qr.getId(), new long[3]);
                    return new QrPerformanceItem(
                            qr.getId(), qr.getLabel(), qr.getCode(), qr.isEnabled(),
                            Math.max(arr[0], qr.getScanCount()), arr[1], arr[2]
                    );
                })
                .toList();

        // Recent activity
        List<ActivityItem> recentActivity = analyticsEventRepository
                .findTop25ByBusinessIdAndTenantIdOrderByCreatedAtDesc(biz.getId(), tenantId)
                .stream()
                .map(ev -> new ActivityItem(
                        ev.getId(),
                        ev.getEventType(),
                        formatEventTitle(ev.getEventType()),
                        ev.getMetadata() != null ? ev.getMetadata() : "",
                        ev.getLanguageCode(),
                        ev.isDemo(),
                        ev.getCreatedAt()
                ))
                .toList();

        SummaryMetrics summary = new SummaryMetrics(
                scans, uniqueSessions, submissions, drafts, copies, clicks,
                includesDemo, aiReviewService.getProviderMode()
        );

        return new AnalyticsDashboardResponse(
                clampedDays, summary, dailySeries, languageBreakdown,
                engagementBreakdown, serviceBreakdown, qrPerformance, recentActivity
        );
    }

    private long countType(List<AnalyticsEvent> events, String type) {
        return events.stream().filter(e -> type.equals(e.getEventType())).count();
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }

    private String formatEventTitle(String eventType) {
        return switch (eventType) {
            case "QR_SCAN" -> "QR code scanned";
            case "FEEDBACK_SUBMITTED" -> "Customer feedback entered";
            case "AI_DRAFT_GENERATED" -> "AI review drafts generated";
            case "COPY_EVENT" -> "Review text copied";
            case "REVIEW_CLICK" -> "Google review link opened";
            default -> eventType.replace("_", " ");
        };
    }
}
