package com.quickreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class ReviewDtos {
    public record AutoReplySettingResponse(
            UUID id,
            UUID businessId,
            boolean enabled,
            String replyTone,
            String replyMode,
            String signature,
            Instant updatedAt
    ) {}

    public record UpdateAutoReplySettingRequest(
            boolean enabled,
            @NotBlank String replyTone,
            @NotBlank String replyMode,
            @Size(max = 180) String signature
    ) {}

    public record GoogleReviewResponse(
            UUID id,
            UUID businessId,
            String externalReviewId,
            String reviewerName,
            int starRating,
            String reviewComment,
            String languageCode,
            Instant reviewDate,
            String aiReplyText,
            String replyStatus,
            String replyProvider,
            Instant repliedAt,
            boolean isDemo
    ) {}

    public record UpdateReplyRequest(
            @NotBlank(message = "Reply text cannot be empty")
            @Size(max = 2000)
            String replyText,
            boolean publish
    ) {}

    public record SyncReviewsResponse(
            int fetchedCount,
            int autoRepliedCount,
            String syncSource,
            List<GoogleReviewResponse> reviews
    ) {}

    public record ReviewsInboxResponse(
            AutoReplySettingResponse settings,
            int totalReviews,
            int repliedCount,
            int pendingCount,
            double averageRating,
            String aiProviderMode,
            boolean includesDemoData,
            List<GoogleReviewResponse> reviews
    ) {}
}
