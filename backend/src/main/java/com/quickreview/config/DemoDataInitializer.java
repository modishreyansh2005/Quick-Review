package com.quickreview.config;

import com.quickreview.entity.*;
import com.quickreview.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Component
public class DemoDataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);
    public static final String DEMO_EMAIL = "demo@quickreview.app";
    public static final String DEMO_PASSWORD = "DemoUser@2026";
    public static final String DEMO_GOOGLE_REVIEW_URL = "https://g.page/r/CVHFLYn-9nKhEBM/review";

    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final TenantMemberRepository tenantMemberRepository;
    private final BusinessRepository businessRepository;
    private final LanguageRepository languageRepository;
    private final BusinessLanguageRepository businessLanguageRepository;
    private final BusinessServiceRepository businessServiceRepository;
    private final QrCodeRepository qrCodeRepository;
    private final CustomerSessionRepository sessionRepository;
    private final CustomerFeedbackRepository feedbackRepository;
    private final AiDraftRepository aiDraftRepository;
    private final ReviewClickRepository reviewClickRepository;
    private final AnalyticsEventRepository analyticsEventRepository;
    private final GoogleReviewRepository googleReviewRepository;
    private final AutoReplySettingRepository autoReplySettingRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataInitializer(
            UserRepository userRepository,
            TenantRepository tenantRepository,
            TenantMemberRepository tenantMemberRepository,
            BusinessRepository businessRepository,
            LanguageRepository languageRepository,
            BusinessLanguageRepository businessLanguageRepository,
            BusinessServiceRepository businessServiceRepository,
            QrCodeRepository qrCodeRepository,
            CustomerSessionRepository sessionRepository,
            CustomerFeedbackRepository feedbackRepository,
            AiDraftRepository aiDraftRepository,
            ReviewClickRepository reviewClickRepository,
            AnalyticsEventRepository analyticsEventRepository,
            GoogleReviewRepository googleReviewRepository,
            AutoReplySettingRepository autoReplySettingRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.tenantMemberRepository = tenantMemberRepository;
        this.businessRepository = businessRepository;
        this.languageRepository = languageRepository;
        this.businessLanguageRepository = businessLanguageRepository;
        this.businessServiceRepository = businessServiceRepository;
        this.qrCodeRepository = qrCodeRepository;
        this.sessionRepository = sessionRepository;
        this.feedbackRepository = feedbackRepository;
        this.aiDraftRepository = aiDraftRepository;
        this.reviewClickRepository = reviewClickRepository;
        this.analyticsEventRepository = analyticsEventRepository;
        this.googleReviewRepository = googleReviewRepository;
        this.autoReplySettingRepository = autoReplySettingRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByEmailIgnoreCase(DEMO_EMAIL)) {
            // Keep the demo business's Google Review link synced to the configured official link
            tenantRepository.findBySlug("saffron-bean-demo").ifPresent(demoTenant -> {
                businessRepository.findFirstByTenantIdOrderByCreatedAtAsc(demoTenant.getId()).ifPresent(demoBiz -> {
                    if (!DEMO_GOOGLE_REVIEW_URL.equals(demoBiz.getGoogleReviewUrl())) {
                        demoBiz.setGoogleReviewUrl(DEMO_GOOGLE_REVIEW_URL);
                        businessRepository.save(demoBiz);
                        log.info("Updated demo business Google Review URL to {}", DEMO_GOOGLE_REVIEW_URL);
                    }
                    seedDemoReviewsIfMissing(demoTenant.getId(), demoBiz);
                });
            });
            return;
        }
        log.info("Seeding Quick Review demo workspace (demo@quickreview.app / DemoUser@2026)");

        Tenant tenant = new Tenant();
        tenant.setName("Saffron & Bean Hospitality");
        tenant.setSlug("saffron-bean-demo");
        tenant.setPlan("MVP");
        tenant.setDemo(true);
        tenant = tenantRepository.save(tenant);

        User user = new User();
        user.setEmail(DEMO_EMAIL);
        user.setFullName("Aarav Patel");
        user.setPasswordHash(passwordEncoder.encode(DEMO_PASSWORD));
        user.setRole("OWNER");
        user.setActive(true);
        user = userRepository.save(user);

        TenantMember member = new TenantMember();
        member.setTenantId(tenant.getId());
        member.setUserId(user.getId());
        member.setRole("OWNER");
        tenantMemberRepository.save(member);

        Business biz = new Business();
        biz.setTenantId(tenant.getId());
        biz.setName("Saffron & Bean Café");
        biz.setCategory("Café & Artisan Bakery");
        biz.setDescription("Specialty coffee roasters, warm sourdough bakes, and calm workspace seating in the heart of Navrangpura.");
        biz.setAddress("14 CG Road, Navrangpura");
        biz.setCity("Ahmedabad");
        biz.setCountry("India");
        biz.setPhone("+91 79 4001 2288");
        biz.setWebsite("https://saffronandbean.example.com");
        biz.setGoogleReviewUrl(DEMO_GOOGLE_REVIEW_URL);
        biz.setGooglePlaceId("ChIJDemoSaffronBeanAhmedabad");
        biz.setDefaultLanguageCode("en");
        biz.setOnboardingCompleted(true);
        biz.setDemo(true);
        biz = businessRepository.save(biz);

        // Enable English, Hindi, Gujarati
        for (Language lang : languageRepository.findAllByActiveTrueOrderByDisplayOrderAsc()) {
            BusinessLanguage bl = new BusinessLanguage();
            bl.setTenantId(tenant.getId());
            bl.setBusinessId(biz.getId());
            bl.setLanguageId(lang.getId());
            bl.setEnabled(true);
            bl.setDefault("en".equals(lang.getCode()));
            businessLanguageRepository.save(bl);
        }

        // Seed 6 realistic services
        List<BusinessService> services = new ArrayList<>();
        String[][] serviceDefs = {
                {"Specialty Coffee Bar", "Pour-overs, cortados, and seasonal espresso blends", "Beverages"},
                {"Artisan Sourdough & Bakery", "Fresh morning croissants, focaccia, and sourdough loaves", "Bakery"},
                {"Breakfast & Brunch Menu", "Made-to-order bowls, toast plates, and savory waffles", "Dining"},
                {"Takeaway & Quick Pickup", "Express counter pickup and eco-friendly packaging", "Service"},
                {"Calm Work Lounge", "Quiet seating, fast Wi-Fi, and power outlets", "Experience"},
                {"Catering & Event Platters", "Custom coffee urns and pastry boxes for meetings", "Events"}
        };
        for (int i = 0; i < serviceDefs.length; i++) {
            BusinessService svc = new BusinessService();
            svc.setTenantId(tenant.getId());
            svc.setBusinessId(biz.getId());
            svc.setName(serviceDefs[i][0]);
            svc.setDescription(serviceDefs[i][1]);
            svc.setCategoryTag(serviceDefs[i][2]);
            svc.setEnabled(true);
            svc.setDisplayOrder(i);
            services.add(businessServiceRepository.save(svc));
        }

        // Seed 3 QR codes
        QrCode qrCounter = createQr(tenant.getId(), biz.getId(), "QRCAFE01", "Front Counter Stand", "Billing desk acrylic stand", "en", services.get(0).getId(), true);
        QrCode qrTable = createQr(tenant.getId(), biz.getId(), "QRCAFE02", "Lounge Table Tent", "Tables 1 to 12", "gu", services.get(4).getId(), true);
        QrCode qrTakeaway = createQr(tenant.getId(), biz.getId(), "QRCAFE03", "Takeaway Bag Sticker", "Printed sticker on delivery & pickup bags", "hi", services.get(3).getId(), true);
        List<QrCode> qrs = List.of(qrCounter, qrTable, qrTakeaway);

        // Seed realistic historical events across the last 14 days
        Random rng = new Random(42);
        String[] langs = {"en", "en", "en", "hi", "gu", "gu"};
        String[] samplesEn = {
                "The pour-over coffee was freshly brewed and the seating area was quiet for morning work.",
                "Ordered the sourdough toast and cappuccino. Service took around 10 minutes and food was warm.",
                "Picked up a pastry box on the way to the office. Packaging was neat and easy to carry."
        };
        String[] samplesHi = {
                "कॉफी का स्वाद अच्छा था और सुबह काम करने के लिए जगह शांत थी।",
                "टेकअवे ऑर्डर समय पर तैयार मिला और पैकिंग साफ-सुथरी थी।"
        };
        String[] samplesGu = {
                "કોફી સરસ હતી અને બેસવાની જગ્યા શાંત અને સ્વચ્છ હતી.",
                "બ્રેકફાસ્ટ તાજો હતો અને સ્ટાફનો વ્યવહાર નમ્ર હતો."
        };

        Instant now = Instant.now();
        int[] scanCountsPerQr = {0, 0, 0};

        for (int dayOffset = 13; dayOffset >= 0; dayOffset--) {
            int dailyScans = 6 + rng.nextInt(10);
            for (int i = 0; i < dailyScans; i++) {
                int qrIdx = rng.nextInt(qrs.size());
                QrCode qr = qrs.get(qrIdx);
                String lang = langs[rng.nextInt(langs.length)];
                Instant eventTime = now.minus(dayOffset, ChronoUnit.DAYS)
                        .minus(rng.nextInt(600), ChronoUnit.MINUTES);

                CustomerSession session = new CustomerSession();
                session.setTenantId(tenant.getId());
                session.setBusinessId(biz.getId());
                session.setQrCodeId(qr.getId());
                session.setSessionToken("demo_sess_" + dayOffset + "_" + i + "_" + rng.nextInt(9999));
                session.setLanguageCode(lang);
                session.setUserAgent("Mozilla/5.0 (Mobile Demo)");
                session.setCreatedAt(eventTime);
                session.setLastSeenAt(eventTime);
                session = sessionRepository.save(session);

                scanCountsPerQr[qrIdx]++;
                saveEvent(tenant.getId(), biz.getId(), qr.getId(), session.getId(), null,
                        "QR_SCAN", lang, "Demo scan · " + qr.getLabel(), eventTime);

                // ~55% submit feedback
                if (rng.nextInt(100) < 55) {
                    BusinessService svc = services.get(rng.nextInt(services.size()));
                    String fbText = switch (lang) {
                        case "hi" -> samplesHi[rng.nextInt(samplesHi.length)];
                        case "gu" -> samplesGu[rng.nextInt(samplesGu.length)];
                        default -> samplesEn[rng.nextInt(samplesEn.length)];
                    };
                    CustomerFeedback fb = new CustomerFeedback();
                    fb.setTenantId(tenant.getId());
                    fb.setBusinessId(biz.getId());
                    fb.setQrCodeId(qr.getId());
                    fb.setSessionId(session.getId());
                    fb.setServiceId(svc.getId());
                    fb.setLanguageCode(lang);
                    fb.setOriginalFeedback(fbText);
                    fb.setSelectedTone(rng.nextBoolean() ? "natural" : "professional");
                    fb.setFinalReviewText(fbText);
                    fb.setCustomerRating(3 + rng.nextInt(3));
                    fb.setDemo(true);
                    fb.setCreatedAt(eventTime.plusSeconds(35));
                    fb.setUpdatedAt(eventTime.plusSeconds(60));
                    fb = feedbackRepository.save(fb);

                    saveEvent(tenant.getId(), biz.getId(), qr.getId(), session.getId(), fb.getId(),
                            "FEEDBACK_SUBMITTED", lang, "Demo feedback · " + svc.getName(), eventTime.plusSeconds(35));

                    // AI draft generation
                    AiDraft draft = new AiDraft();
                    draft.setTenantId(tenant.getId());
                    draft.setBusinessId(biz.getId());
                    draft.setFeedbackId(fb.getId());
                    draft.setTone("natural");
                    draft.setLanguageCode(lang);
                    draft.setDraftText(fbText);
                    draft.setProvider("DEMO");
                    draft.setModel("demo-seed");
                    draft.setWasSelected(true);
                    draft.setCreatedAt(eventTime.plusSeconds(42));
                    aiDraftRepository.save(draft);

                    saveEvent(tenant.getId(), biz.getId(), qr.getId(), session.getId(), fb.getId(),
                            "AI_DRAFT_GENERATED", lang, "Demo AI drafts (3 tones)", eventTime.plusSeconds(42));

                    // ~75% copy
                    if (rng.nextInt(100) < 75) {
                        fb.setCopiedToClipboard(true);
                        feedbackRepository.save(fb);
                        saveEvent(tenant.getId(), biz.getId(), qr.getId(), session.getId(), fb.getId(),
                                "COPY_EVENT", lang, "Demo review copied", eventTime.plusSeconds(55));

                        // ~80% click Google Review destination link
                        if (rng.nextInt(100) < 80) {
                            ReviewClick rc = new ReviewClick();
                            rc.setTenantId(tenant.getId());
                            rc.setBusinessId(biz.getId());
                            rc.setQrCodeId(qr.getId());
                            rc.setSessionId(session.getId());
                            rc.setFeedbackId(fb.getId());
                            rc.setDestinationUrl(biz.getGoogleReviewUrl());
                            rc.setLanguageCode(lang);
                            rc.setDemo(true);
                            rc.setCreatedAt(eventTime.plusSeconds(68));
                            reviewClickRepository.save(rc);

                            saveEvent(tenant.getId(), biz.getId(), qr.getId(), session.getId(), fb.getId(),
                                    "REVIEW_CLICK", lang, "Demo destination click · Google Reviews", eventTime.plusSeconds(68));
                        }
                    }
                }
            }
        }

        for (int i = 0; i < qrs.size(); i++) {
            QrCode qr = qrs.get(i);
            qr.setScanCount(scanCountsPerQr[i]);
            qrCodeRepository.save(qr);
        }

        seedDemoReviewsIfMissing(tenant.getId(), biz);
    }

    private void seedDemoReviewsIfMissing(UUID tenantId, Business biz) {
        if (autoReplySettingRepository.findByBusinessIdAndTenantId(biz.getId(), tenantId).isEmpty()) {
            AutoReplySetting setting = new AutoReplySetting();
            setting.setTenantId(tenantId);
            setting.setBusinessId(biz.getId());
            setting.setEnabled(true);
            setting.setReplyTone("warm");
            setting.setReplyMode("FOUR_PLUS_ONLY");
            setting.setSignature(biz.getName() + " Team");
            autoReplySettingRepository.save(setting);
        }

        if (googleReviewRepository.countByBusinessIdAndTenantId(biz.getId(), tenantId) > 0) {
            return;
        }

        Instant now = Instant.now();
        Object[][] seeds = {
                {"demo_rev_1", "Sneha Kulkarni", 5, "en", "Wonderful pour-over coffee and peaceful seating to get morning work done. Staff was genuinely welcoming.", 2, "AUTO_REPLIED",
                        "Thank you so much for taking the time to share this, Sneha! We're delighted you had a great visit to Saffron & Bean Café and can't wait to welcome you back. — Saffron & Bean Café Team"},
                {"demo_rev_2", "પાર્થ પટેલ", 5, "gu", "કોફી સરસ હતી અને બેસવાની જગ્યા શાંત અને સ્વચ્છ હતી. સ્ટાફનો વ્યવહાર નમ્ર હતો.", 18, "AUTO_REPLIED",
                        "તમારા સુંદર રિવ્યૂ બદલ ખૂબ ખૂબ આભાર, પાર્થ! અમને આનંદ છે કે Saffron & Bean Café ખાતે તમારો અનુભવ સારો રહ્યો. જલ્દી જ ફરી તમારી સેવા કરવાની આશા છે. — Saffron & Bean Café Team"},
                {"demo_rev_3", "रोहित वर्मा", 4, "hi", "कॉफी का स्वाद अच्छा था और पैकिंग साफ-सुथरी थी। वीकेंड पर थोड़ा इंतज़ार करना पड़ा।", 36, "AUTO_REPLIED",
                        "आपकी शानदार समीक्षा के लिए बहुत-बहुत धन्यवाद, रोहित! हमें खुशी है कि आपको Saffron & Bean Café में अच्छा अनुभव मिला। जल्द ही फिर से आपकी सेवा करने की उम्मीद है। — Saffron & Bean Café Team"},
                {"demo_rev_4", "Vikram Shah", 2, "en", "Coffee tasted good, but our brunch order took nearly 25 minutes during peak hours.", 52, "DRAFT",
                        "Thank you for sharing your honest feedback, Vikram. We're sorry your wait at Saffron & Bean Café was longer than expected during peak hours. We're reviewing this with our team so we can improve, and we'd appreciate another chance to serve you better. — Saffron & Bean Café Team"},
                {"demo_rev_5", "Divya Nair", 5, "en", "Picked up a box of sourdough croissants for an office meeting — fresh, flaky, and neatly packed.", 90, "PUBLISHED",
                        "Thanks so much for visiting Saffron & Bean Café, Divya! We really appreciate your feedback and hope to see you again soon. — Saffron & Bean Café Team"}
        };

        for (Object[] s : seeds) {
            GoogleReview rev = new GoogleReview();
            rev.setTenantId(tenantId);
            rev.setBusinessId(biz.getId());
            rev.setExternalReviewId((String) s[0]);
            rev.setReviewerName((String) s[1]);
            rev.setStarRating((Integer) s[2]);
            rev.setLanguageCode((String) s[3]);
            rev.setReviewComment((String) s[4]);
            Instant dt = now.minus((Integer) s[5], ChronoUnit.HOURS);
            rev.setReviewDate(dt);
            String status = (String) s[6];
            rev.setReplyStatus(status);
            rev.setAiReplyText((String) s[7]);
            rev.setReplyProvider("MOCK_FALLBACK");
            if ("AUTO_REPLIED".equals(status) || "PUBLISHED".equals(status)) {
                rev.setRepliedAt(dt.plus(12, ChronoUnit.MINUTES));
            }
            rev.setDemo(true);
            googleReviewRepository.save(rev);
        }
    }

    private QrCode createQr(UUID tenantId, UUID bizId, String code, String label, String hint, String lang, UUID svcId, boolean enabled) {
        QrCode qr = new QrCode();
        qr.setTenantId(tenantId);
        qr.setBusinessId(bizId);
        qr.setCode(code);
        qr.setLabel(label);
        qr.setLocationHint(hint);
        qr.setDefaultLanguageCode(lang);
        qr.setDefaultServiceId(svcId);
        qr.setEnabled(enabled);
        qr.setScanCount(0);
        return qrCodeRepository.save(qr);
    }

    private void saveEvent(UUID tenantId, UUID bizId, UUID qrId, UUID sessionId, UUID feedbackId,
                           String type, String lang, String metadata, Instant createdAt) {
        AnalyticsEvent ev = new AnalyticsEvent();
        ev.setTenantId(tenantId);
        ev.setBusinessId(bizId);
        ev.setQrCodeId(qrId);
        ev.setSessionId(sessionId);
        ev.setFeedbackId(feedbackId);
        ev.setEventType(type);
        ev.setLanguageCode(lang);
        ev.setMetadata(metadata);
        ev.setDemo(true);
        ev.setCreatedAt(createdAt);
        analyticsEventRepository.save(ev);
    }
}
