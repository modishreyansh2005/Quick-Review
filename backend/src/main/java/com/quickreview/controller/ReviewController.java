package com.quickreview.controller;

import com.quickreview.dto.ReviewDtos.*;
import com.quickreview.service.ReviewReplyService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/businesses/{businessId}/reviews")
public class ReviewController {

    private final ReviewReplyService reviewReplyService;

    public ReviewController(ReviewReplyService reviewReplyService) {
        this.reviewReplyService = reviewReplyService;
    }

    @GetMapping
    public ReviewsInboxResponse getInbox(@PathVariable UUID businessId) {
        return reviewReplyService.getInbox(businessId);
    }

    @PutMapping("/settings")
    public AutoReplySettingResponse updateSettings(
            @PathVariable UUID businessId,
            @Valid @RequestBody UpdateAutoReplySettingRequest request
    ) {
        return reviewReplyService.updateSettings(businessId, request);
    }

    @PostMapping("/sync")
    public SyncReviewsResponse syncAndAutoReply(@PathVariable UUID businessId) {
        return reviewReplyService.syncAndAutoReply(businessId);
    }

    @PostMapping("/{reviewId}/regenerate")
    public GoogleReviewResponse regenerateReply(
            @PathVariable UUID businessId,
            @PathVariable UUID reviewId
    ) {
        return reviewReplyService.regenerateReply(businessId, reviewId);
    }

    @PutMapping("/{reviewId}/reply")
    public GoogleReviewResponse saveOrPublishReply(
            @PathVariable UUID businessId,
            @PathVariable UUID reviewId,
            @Valid @RequestBody UpdateReplyRequest request
    ) {
        return reviewReplyService.saveOrPublishReply(businessId, reviewId, request);
    }
}
