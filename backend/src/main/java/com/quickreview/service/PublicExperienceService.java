package com.quickreview.service;

import com.quickreview.dto.PublicDtos.*;
import com.quickreview.entity.*;
import com.quickreview.exception.ApiException;
import com.quickreview.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class PublicExperienceService {

    private final QrCodeRepository qrCodeRepository;
    private final BusinessRepository businessRepository;
    private final BusinessServiceRepository businessServiceRepository;
    private final BusinessLanguageRepository businessLanguageRepository;
    private final LanguageRepository languageRepository;
    private final CustomerSessionRepository sessionRepository;
    private final CustomerFeedbackRepository feedbackRepository;
    private final AiDraftRepository aiDraftRepository;
    private final ReviewClickRepository reviewClickRepository;
    private final AnalyticsEventRepository analyticsEventRepository;
    private final AiReviewService aiReviewService;

    public PublicExperienceService(
            QrCodeRepository qrCodeRepository,
            BusinessRepository businessRepository,
            BusinessServiceRepository businessServiceRepository,
            BusinessLanguageRepository businessLanguageRepository,
            LanguageRepository languageRepository,
            CustomerSessionRepository sessionRepository,
            CustomerFeedbackRepository feedbackRepository,
            AiDraftRepository aiDraftRepository,
            ReviewClickRepository reviewClickRepository,
            AnalyticsEventRepository analyticsEventRepository,
            AiReviewService aiReviewService
    ) {
        this.qrCodeRepository = qrCodeRepository;
        this.businessRepository = businessRepository;
        this.businessServiceRepository = businessServiceRepository;
        this.businessLanguageRepository = businessLanguageRepository;
        this.languageRepository = languageRepository;
        this.sessionRepository = sessionRepository;
        this.feedbackRepository = feedbackRepository;
        this.aiDraftRepository = aiDraftRepository;
        this.reviewClickRepository = reviewClickRepository;
        this.analyticsEventRepository = analyticsEventRepository;
        this.aiReviewService = aiReviewService;
    }

    public PublicQrExperienceResponse getExperience(String code) {
        QrCode qr = qrCodeRepository.findByCode(code.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "This QR code was not found."));
        Business biz = businessRepository.findById(qr.getBusinessId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Business not found."));

        List<Language> allLanguages = languageRepository.findAllByActiveTrueOrderByDisplayOrderAsc();
        Map<UUID, Language> langById = new HashMap<>();
        allLanguages.forEach(l -> langById.put(l.getId(), l));

        List<PublicLanguageItem> enabledLanguages = businessLanguageRepository
                .findAllByBusinessIdAndEnabledTrue(biz.getId())
                .stream()
                .map(bl -> langById.get(bl.getLanguageId()))
                .filter(Objects::nonNull)
                .sorted(Comparator.comparingInt(Language::getDisplayOrder))
                .map(l -> new PublicLanguageItem(l.getCode(), l.getName(), l.getNativeName()))
                .toList();

        if (enabledLanguages.isEmpty()) {
            enabledLanguages = allLanguages.stream()
                    .map(l -> new PublicLanguageItem(l.getCode(), l.getName(), l.getNativeName()))
                    .toList();
        }

        List<PublicServiceItem> services = businessServiceRepository
                .findAllByBusinessIdAndEnabledTrueOrderByDisplayOrderAscCreatedAtAsc(biz.getId())
                .stream()
                .map(s -> new PublicServiceItem(s.getId(), s.getName(), s.getDescription(), s.getCategoryTag()))
                .toList();

        return new PublicQrExperienceResponse(
                qr.getId(),
                qr.getCode(),
                qr.getLabel(),
                qr.isEnabled(),
                biz.getId(),
                biz.getName(),
                biz.getCategory(),
                biz.getDescription(),
                biz.getAddress(),
                biz.getCity(),
                biz.getCountry(),
                resolveDirectReviewUrl(biz.getGoogleReviewUrl(), biz.getGooglePlaceId()),
                qr.getDefaultLanguageCode() != null ? qr.getDefaultLanguageCode() : biz.getDefaultLanguageCode(),
                qr.getDefaultServiceId(),
                enabledLanguages,
                services,
                aiReviewService.getProviderMode()
        );
    }

    @Transactional
    public ScanResponse recordScan(String code, ScanRequest req, String userAgent) {
        QrCode qr = requireActiveQr(code);
        Business biz = businessRepository.findById(qr.getBusinessId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Business not found."));

        String token = (req != null && req.sessionToken() != null && !req.sessionToken().isBlank())
                ? req.sessionToken().trim()
                : "sess_" + UUID.randomUUID().toString().replace("-", "");

        CustomerSession session = sessionRepository.findBySessionToken(token).orElse(null);
        boolean isNewSession = false;
        if (session == null) {
            isNewSession = true;
            session = new CustomerSession();
            session.setTenantId(biz.getTenantId());
            session.setBusinessId(biz.getId());
            session.setQrCodeId(qr.getId());
            session.setSessionToken(token);
            session.setLanguageCode(req != null && req.languageCode() != null ? req.languageCode() : qr.getDefaultLanguageCode());
            session.setUserAgent(truncate(userAgent, 390));
            session = sessionRepository.save(session);
        } else {
            session.setLastSeenAt(Instant.now());
            sessionRepository.save(session);
        }

        // Only increment scan count when opening a fresh session for this QR scan
        if (isNewSession) {
            qr.setScanCount(qr.getScanCount() + 1);
            qrCodeRepository.save(qr);

            logEvent(biz.getTenantId(), biz.getId(), qr.getId(), session.getId(), null,
                    "QR_SCAN", session.getLanguageCode(), "Scanned " + qr.getLabel());
        }

        return new ScanResponse(session.getSessionToken(), session.getId(), qr.getScanCount());
    }

    @Transactional
    public GenerateDraftsResponse generateDrafts(String code, GenerateDraftsRequest req) {
        QrCode qr = requireActiveQr(code);
        Business biz = businessRepository.findById(qr.getBusinessId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Business not found."));

        CustomerSession session = resolveSession(req.sessionToken(), biz, qr, req.languageCode());
        String serviceName = null;
        if (req.serviceId() != null) {
            serviceName = businessServiceRepository.findById(req.serviceId())
                    .filter(s -> s.getBusinessId().equals(biz.getId()))
                    .map(BusinessService::getName)
                    .orElse(null);
        }

        String cleanRaw = req.feedbackText() != null ? req.feedbackText().trim() : "";
        List<String> highlights = req.highlights() != null
                ? req.highlights().stream().filter(h -> h != null && !h.isBlank()).map(String::trim).limit(6).toList()
                : List.of();
        int variant = req.variant() != null ? req.variant() : 0;

        String recordedSummary = !cleanRaw.isEmpty()
                ? cleanRaw
                : (!highlights.isEmpty() ? "Highlights: " + String.join(", ", highlights) : "Instant AI drafts");

        CustomerFeedback feedback = new CustomerFeedback();
        feedback.setTenantId(biz.getTenantId());
        feedback.setBusinessId(biz.getId());
        feedback.setQrCodeId(qr.getId());
        feedback.setSessionId(session.getId());
        feedback.setServiceId(req.serviceId());
        feedback.setLanguageCode(req.languageCode().trim().toLowerCase(Locale.ROOT));
        feedback.setOriginalFeedback(recordedSummary);
        feedback.setDemo(false);
        feedback = feedbackRepository.save(feedback);

        logEvent(biz.getTenantId(), biz.getId(), qr.getId(), session.getId(), feedback.getId(),
                "FEEDBACK_SUBMITTED", feedback.getLanguageCode(),
                serviceName != null ? "Service: " + serviceName : "General Visit");

        AiReviewService.DraftResult generated = aiReviewService.generateDrafts(
                biz.getName(), biz.getCategory(), serviceName, feedback.getLanguageCode(), cleanRaw, highlights, variant
        );

        List<AiDraftItem> savedItems = new ArrayList<>();
        savedItems.add(saveDraft(biz, feedback, "natural", generated.natural(), generated.provider(), generated.model()));
        savedItems.add(saveDraft(biz, feedback, "professional", generated.professional(), generated.provider(), generated.model()));
        savedItems.add(saveDraft(biz, feedback, "short", generated.shortDraft(), generated.provider(), generated.model()));

        logEvent(biz.getTenantId(), biz.getId(), qr.getId(), session.getId(), feedback.getId(),
                "AI_DRAFT_GENERATED", feedback.getLanguageCode(),
                "3 drafts via " + generated.provider());

        return new GenerateDraftsResponse(
                feedback.getId(), generated.provider(), generated.model(), generated.usedFallback(), savedItems
        );
    }

    @Transactional
    public void updateSelection(String code, SelectReviewRequest req) {
        QrCode qr = requireActiveQr(code);
        if (req.feedbackId() == null) return;
        CustomerFeedback feedback = feedbackRepository.findByIdAndBusinessId(req.feedbackId(), qr.getBusinessId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Feedback entry not found."));

        if (req.selectedTone() != null) {
            feedback.setSelectedTone(req.selectedTone().trim().toLowerCase(Locale.ROOT));
            List<AiDraft> drafts = aiDraftRepository.findAllByFeedbackIdOrderByCreatedAtAsc(feedback.getId());
            for (AiDraft d : drafts) {
                d.setWasSelected(d.getTone().equalsIgnoreCase(req.selectedTone()));
            }
            aiDraftRepository.saveAll(drafts);
        }
        if (req.finalReviewText() != null) {
            feedback.setFinalReviewText(req.finalReviewText().trim());
        }
        if (req.customerRating() != null) {
            feedback.setCustomerRating(req.customerRating());
        }
        feedbackRepository.save(feedback);
    }

    @Transactional
    public void recordCopyEvent(String code, TrackEventRequest req) {
        QrCode qr = requireActiveQr(code);
        Business biz = businessRepository.findById(qr.getBusinessId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Business not found."));
        CustomerSession session = resolveSession(req.sessionToken(), biz, qr, req.languageCode());

        if (req.feedbackId() != null) {
            feedbackRepository.findByIdAndBusinessId(req.feedbackId(), biz.getId()).ifPresent(fb -> {
                fb.setCopiedToClipboard(true);
                feedbackRepository.save(fb);
            });
        }
        logEvent(biz.getTenantId(), biz.getId(), qr.getId(), session.getId(), req.feedbackId(),
                "COPY_EVENT", req.languageCode() != null ? req.languageCode() : session.getLanguageCode(),
                "Copied approved review text");
    }

    @Transactional
    public ClickResponse recordReviewClick(String code, TrackEventRequest req) {
        QrCode qr = requireActiveQr(code);
        Business biz = businessRepository.findById(qr.getBusinessId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Business not found."));
        CustomerSession session = resolveSession(req.sessionToken(), biz, qr, req.languageCode());

        String destination = resolveDirectReviewUrl(biz.getGoogleReviewUrl(), biz.getGooglePlaceId());
        if (destination == null || destination.isBlank()) {
            destination = "https://search.google.com/local/writereview";
        }

        ReviewClick click = new ReviewClick();
        click.setTenantId(biz.getTenantId());
        click.setBusinessId(biz.getId());
        click.setQrCodeId(qr.getId());
        click.setSessionId(session.getId());
        click.setFeedbackId(req.feedbackId());
        click.setDestinationUrl(destination);
        click.setLanguageCode(req.languageCode() != null ? req.languageCode() : session.getLanguageCode());
        click.setDemo(false);
        click = reviewClickRepository.save(click);

        logEvent(biz.getTenantId(), biz.getId(), qr.getId(), session.getId(), req.feedbackId(),
                "REVIEW_CLICK", click.getLanguageCode(),
                "Opened Google Review destination URL");

        return new ClickResponse(click.getId(), destination);
    }

    private AiDraftItem saveDraft(Business biz, CustomerFeedback feedback, String tone, String text, String provider, String model) {
        AiDraft draft = new AiDraft();
        draft.setTenantId(biz.getTenantId());
        draft.setBusinessId(biz.getId());
        draft.setFeedbackId(feedback.getId());
        draft.setTone(tone);
        draft.setLanguageCode(feedback.getLanguageCode());
        draft.setDraftText(text);
        draft.setProvider(provider);
        draft.setModel(model);
        draft.setWasSelected(false);
        draft = aiDraftRepository.save(draft);
        return new AiDraftItem(draft.getId(), draft.getTone(), draft.getDraftText(), draft.getProvider(), draft.getModel());
    }

    private QrCode requireActiveQr(String code) {
        QrCode qr = qrCodeRepository.findByCode(code.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "QR code not found."));
        if (!qr.isEnabled()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "This QR code is currently disabled by the business.");
        }
        return qr;
    }

    private CustomerSession resolveSession(String token, Business biz, QrCode qr, String lang) {
        if (token != null && !token.isBlank()) {
            Optional<CustomerSession> existing = sessionRepository.findBySessionToken(token.trim());
            if (existing.isPresent()) {
                CustomerSession s = existing.get();
                s.setLastSeenAt(Instant.now());
                if (lang != null && !lang.isBlank()) s.setLanguageCode(lang.trim().toLowerCase(Locale.ROOT));
                return sessionRepository.save(s);
            }
        }
        CustomerSession session = new CustomerSession();
        session.setTenantId(biz.getTenantId());
        session.setBusinessId(biz.getId());
        session.setQrCodeId(qr.getId());
        session.setSessionToken("sess_" + UUID.randomUUID().toString().replace("-", ""));
        session.setLanguageCode(lang != null && !lang.isBlank() ? lang.trim().toLowerCase(Locale.ROOT) : "en");
        return sessionRepository.save(session);
    }

    private void logEvent(UUID tenantId, UUID bizId, UUID qrId, UUID sessionId, UUID feedbackId,
                          String type, String lang, String metadata) {
        AnalyticsEvent event = new AnalyticsEvent();
        event.setTenantId(tenantId);
        event.setBusinessId(bizId);
        event.setQrCodeId(qrId);
        event.setSessionId(sessionId);
        event.setFeedbackId(feedbackId);
        event.setEventType(type);
        event.setLanguageCode(lang != null ? lang : "en");
        event.setMetadata(truncate(metadata, 950));
        event.setDemo(false);
        analyticsEventRepository.save(event);
    }

    private String resolveDirectReviewUrl(String rawUrl, String placeId) {
        String url = rawUrl != null ? rawUrl.trim() : "";
        if (!url.isEmpty() && !url.toLowerCase(Locale.ROOT).startsWith("http://") && !url.toLowerCase(Locale.ROOT).startsWith("https://")) {
            url = "https://" + url;
        }
        // Upgrade g.page/r/<CODE> links missing /review so Google opens the Write-a-Review popup directly
        if (url.matches("(?i)^https?://g\\.page/r/[A-Za-z0-9_-]+/?$")) {
            url = url.replaceAll("/+$", "") + "/review";
        }
        if (url.toLowerCase(Locale.ROOT).startsWith("http://search.google.com")
                || url.toLowerCase(Locale.ROOT).startsWith("http://g.page")
                || url.toLowerCase(Locale.ROOT).startsWith("http://www.google.com")) {
            url = "https://" + url.substring(7);
        }
        boolean isDirectPopup = url.matches("(?i)^https://search\\.google\\.com/local/writereview\\?[^#]*placeid=[^&\\s]+.*")
                || url.matches("(?i)^https://g\\.page/r/[A-Za-z0-9_-]+/review(/?|\\?.*)?$");
        if (isDirectPopup) {
            return url;
        }
        String cleanPlaceId = placeId != null ? placeId.trim() : "";
        if (!cleanPlaceId.isEmpty()
                && !cleanPlaceId.toLowerCase(Locale.ROOT).startsWith("chijdemo")
                && cleanPlaceId.matches("^ChIJ[A-Za-z0-9_-]{10,}$")) {
            return "https://search.google.com/local/writereview?placeid=" + cleanPlaceId;
        }
        return url;
    }

    private String truncate(String val, int max) {
        if (val == null) return null;
        return val.length() <= max ? val : val.substring(0, max);
    }
}
