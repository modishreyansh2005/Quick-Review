package com.quickreview.controller;

import com.quickreview.dto.PublicDtos.*;
import com.quickreview.service.PublicExperienceService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/public/qr/{code}")
public class PublicExperienceController {

    private final PublicExperienceService publicService;

    public PublicExperienceController(PublicExperienceService publicService) {
        this.publicService = publicService;
    }

    @GetMapping
    public PublicQrExperienceResponse getExperience(@PathVariable String code) {
        return publicService.getExperience(code);
    }

    @PostMapping("/scan")
    public ScanResponse recordScan(
            @PathVariable String code,
            @RequestBody(required = false) ScanRequest request,
            @RequestHeader(value = "User-Agent", required = false) String userAgent
    ) {
        return publicService.recordScan(code, request, userAgent);
    }

    @PostMapping("/drafts")
    public GenerateDraftsResponse generateDrafts(
            @PathVariable String code,
            @Valid @RequestBody GenerateDraftsRequest request
    ) {
        return publicService.generateDrafts(code, request);
    }

    @PostMapping("/selection")
    public ResponseEntity<Map<String, String>> updateSelection(
            @PathVariable String code,
            @Valid @RequestBody SelectReviewRequest request
    ) {
        publicService.updateSelection(code, request);
        return ResponseEntity.ok(Map.of("status", "saved"));
    }

    @PostMapping("/copy")
    public ResponseEntity<Map<String, String>> recordCopy(
            @PathVariable String code,
            @RequestBody TrackEventRequest request
    ) {
        publicService.recordCopyEvent(code, request);
        return ResponseEntity.ok(Map.of("status", "recorded"));
    }

    @PostMapping("/click")
    public ClickResponse recordClick(
            @PathVariable String code,
            @RequestBody TrackEventRequest request
    ) {
        return publicService.recordReviewClick(code, request);
    }
}
