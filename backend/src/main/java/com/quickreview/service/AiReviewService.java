package com.quickreview.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AiReviewService {

    private static final Logger log = LoggerFactory.getLogger(AiReviewService.class);

    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public AiReviewService(
            @Value("${app.openai.api-key:}") String apiKey,
            @Value("${app.openai.model:gpt-4o-mini}") String model,
            @Value("${app.openai.base-url:https://api.openai.com/v1}") String baseUrl,
            ObjectMapper objectMapper
    ) {
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model != null && !model.isBlank() ? model.trim() : "gpt-4o-mini";
        this.baseUrl = baseUrl != null ? baseUrl.replaceAll("/+$", "") : "https://api.openai.com/v1";
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public String getProviderMode() {
        return isOpenAiConfigured() ? "OPENAI" : "MOCK_FALLBACK";
    }

    public boolean isOpenAiConfigured() {
        return !apiKey.isBlank();
    }

    public DraftResult generateDrafts(
            String businessName,
            String businessCategory,
            String serviceName,
            String languageCode,
            String rawFeedback,
            List<String> highlights,
            int variant
    ) {
        String lang = normalizeLanguage(languageCode);
        String cleanFeedback = rawFeedback != null ? rawFeedback.trim() : "";
        String serviceContext = (serviceName != null && !serviceName.isBlank()) ? serviceName.trim() : null;
        String categoryContext = (businessCategory != null && !businessCategory.isBlank()) ? businessCategory.trim() : "local business";
        List<String> cleanHighlights = highlights != null ? highlights : List.of();

        if (isOpenAiConfigured()) {
            try {
                DraftResult aiResult = callOpenAi(businessName, categoryContext, serviceContext, lang, cleanFeedback, cleanHighlights, variant);
                if (aiResult != null) return aiResult;
            } catch (Exception ex) {
                log.warn("OpenAI API failed, falling back gracefully to multilingual generator: {}", ex.getMessage());
            }
        }

        if (!cleanFeedback.isEmpty()) {
            return buildRewrittenDrafts(businessName, serviceContext, lang, cleanFeedback, isOpenAiConfigured());
        }
        return buildReadyToUseDrafts(businessName, categoryContext, serviceContext, lang, cleanHighlights, variant, isOpenAiConfigured());
    }

    private DraftResult callOpenAi(
            String businessName,
            String businessCategory,
            String serviceName,
            String lang,
            String rawFeedback,
            List<String> highlights,
            int variant
    ) throws Exception {
        String langName = switch (lang) {
            case "hi" -> "Hindi (Devanagari script)";
            case "gu" -> "Gujarati (Gujarati script)";
            default -> "English";
        };

        String systemPrompt = """
                You are a helpful Google Business Profile review writing assistant.
                Write 3 complete, ready-to-post, natural human-sounding review drafts in %s:
                1. natural: warm, friendly, conversational tone (2-3 sentences)
                2. professional: clear, courteous, structured tone (2-3 sentences)
                3. short: crisp, concise summary (1-2 sentences)

                RULES:
                - NEVER include brackets like [insert here] or blank placeholders. Every draft must be complete and readable right away.
                - If customer words or highlight chips are given, reflect their EXACT tone and points faithfully (including neutral or constructive feedback).
                - Do not invent fake employee names, prices, or specific dishes not mentioned.
                - Return ONLY valid JSON with keys: "natural", "professional", "short".
                """.formatted(langName);

        StringBuilder userPrompt = new StringBuilder();
        userPrompt.append("Business: ").append(businessName).append(" (").append(businessCategory).append(")");
        if (serviceName != null) userPrompt.append("\nSelected service: ").append(serviceName);
        if (!highlights.isEmpty()) userPrompt.append("\nSelected experience tags: ").append(String.join(", ", highlights));
        if (!rawFeedback.isEmpty()) userPrompt.append("\nCustomer notes: ").append(rawFeedback);
        userPrompt.append("\nVariation seed: ").append(variant);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("temperature", 0.75);
        payload.put("response_format", Map.of("type", "json_object"));
        payload.put("messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", userPrompt.toString())
        ));

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/chat/completions"))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new RuntimeException("OpenAI returned HTTP " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        String content = root.path("choices").path(0).path("message").path("content").asText();
        JsonNode drafts = objectMapper.readTree(content);

        String natural = drafts.path("natural").asText("").trim();
        String professional = drafts.path("professional").asText("").trim();
        String shortDraft = drafts.path("short").asText("").trim();

        if (natural.isEmpty() || professional.isEmpty() || shortDraft.isEmpty()) {
            throw new RuntimeException("Incomplete JSON draft output from OpenAI");
        }
        return new DraftResult("OPENAI", model, false, natural, professional, shortDraft);
    }

    /**
     * Generates complete, realistic, ready-to-copy reviews in English, Hindi, and Gujarati
     * with ZERO blank placeholders, dynamically shaped by business name, service, highlights, and variation index.
     */
    private DraftResult buildReadyToUseDrafts(
            String businessName,
            String category,
            String serviceName,
            String lang,
            List<String> highlights,
            int variant,
            boolean usedFallbackAfterError
    ) {
        int v = Math.abs(variant) % 3;
        boolean hasHighlights = highlights != null && !highlights.isEmpty();
        String joined = hasHighlights ? formatHighlightList(highlights, lang) : "";

        String natural;
        String professional;
        String shortDraft;

        switch (lang) {
            case "hi" -> {
                String svc = serviceName != null ? " — " + serviceName : "";
                String svcPhrase = serviceName != null ? serviceName + " के लिए " : "";
                if (hasHighlights) {
                    natural = switch (v) {
                        case 1 -> "अभी-अभी " + svcPhrase + businessName + " जाना हुआ। सबसे अच्छी बात रही: " + joined + "। कुल मिलाकर मेरा अनुभव सच में काफी सहज रहा।";
                        case 2 -> businessName + " (" + (serviceName != null ? serviceName : category) + ") का मेरा अनुभव काफी साफ-सुथरा रहा। मैंने खास तौर पर " + joined + " महसूस किया।";
                        default -> "मैंने हाल ही में " + svcPhrase + businessName + " की विज़िट की। मुझे यहाँ " + joined + " देखने को मिला, और ओवरऑल एक्सपीरियंस बढ़िया लगा।";
                    };
                    professional = switch (v) {
                        case 1 -> businessName + svc + " में विज़िट के बाद मेरा फीडबैक: " + joined + "। अनुभव स्पष्ट और व्यवस्थित रहा।";
                        case 2 -> businessName + " में " + (serviceName != null ? serviceName : "मेरी विज़िट") + " के दौरान मुख्य बातें ये रहीं — " + joined + "। उम्मीद है यह जानकारी अन्य ग्राहकों के काम आएगी।";
                        default -> businessName + svc + " के बारे में मेरी समीक्षा: यहाँ का अनुभव संतुलित रहा, विशेष रूप से " + joined + "।";
                    };
                    shortDraft = switch (v) {
                        case 1 -> businessName + svc + " पर " + joined + "। अच्छा अनुभव रहा।";
                        case 2 -> svcPhrase + businessName + " की विज़िट: " + joined + "।";
                        default -> businessName + ": " + joined + "।";
                    };
                } else {
                    natural = switch (v) {
                        case 1 -> "हाल ही में " + svcPhrase + businessName + " जाना हुआ। जगह का माहौल अच्छा लगा और पूरा अनुभव आरामदायक रहा। ज़रूर फिर से आना चाहूंगा।";
                        case 2 -> businessName + " में " + (serviceName != null ? serviceName : "विज़िट") + " का अनुभव काफी अच्छा रहा। स्टाफ का व्यवहार विनम्र था और सब कुछ समय पर हुआ।";
                        default -> "मैंने " + svcPhrase + businessName + " की विज़िट की और मेरा अनुभव संतोषजनक रहा। व्यवस्था साफ-सुथरी थी और सेवा भी आसान लगी।";
                    };
                    professional = switch (v) {
                        case 1 -> businessName + svc + " में मेरा अनुभव व्यवस्थित और सकारात्मक रहा। स्टाफ का सहयोग सराहनीय था और वातावरण अच्छा लगा।";
                        case 2 -> businessName + " (" + (serviceName != null ? serviceName : category) + ") के साथ मेरा अनुभव अच्छा रहा। सेवा समय पर और स्पष्ट तरीके से मिली।";
                        default -> "हाल ही में " + businessName + svc + " का उपयोग किया। टीम का व्यवहार पेशेवर था और पूरी विज़िट सहज रही।";
                    };
                    shortDraft = switch (v) {
                        case 1 -> businessName + svc + " पर बढ़िया और सहज अनुभव रहा।";
                        case 2 -> "अच्छी सेवा और साफ माहौल — " + businessName + "।";
                        default -> svcPhrase + businessName + " की विज़िट संतोषजनक रही।";
                    };
                }
            }
            case "gu" -> {
                String svc = serviceName != null ? " — " + serviceName : "";
                String svcPhrase = serviceName != null ? serviceName + " માટે " : "";
                if (hasHighlights) {
                    natural = switch (v) {
                        case 1 -> "તાજેતરમાં " + svcPhrase + businessName + " ની મુલાકાત લીધી. ખાસ કરીને " + joined + " અનુભવવા મળ્યું. એકંદરે સારો અનુભવ રહ્યો.";
                        case 2 -> businessName + " (" + (serviceName != null ? serviceName : category) + ") ખાતે મારી મુલાકાત સરળ રહી. મને ખાસ " + joined + " ગમ્યું.";
                        default -> "મેં હમણાં જ " + svcPhrase + businessName + " ની મુલાકાત લીધી હતી. અહીં " + joined + " જોવા મળ્યું અને મારો અનુભવ સંતોષકારક રહ્યો.";
                    };
                    professional = switch (v) {
                        case 1 -> businessName + svc + " અંગેનો મારો પ્રતિભાવ: " + joined + ". સમગ્ર અનુભવ વ્યવસ્થિત રહ્યો.";
                        case 2 -> businessName + " ખાતે " + (serviceName != null ? serviceName : "મારી મુલાકાત") + " દરમિયાન મુખ્ય મુદ્દાઓ: " + joined + ". આશા છે કે આ અન્ય ગ્રાહકોને ઉપયોગી થશે.";
                        default -> businessName + svc + " ની મારી સમીક્ષા: અહીંનો અનુભવ સ્પષ્ટ અને સારો રહ્યો, ખાસ કરીને " + joined + ".";
                    };
                    shortDraft = switch (v) {
                        case 1 -> businessName + svc + ": " + joined + ". સારો અનુભવ.";
                        case 2 -> svcPhrase + businessName + " ની મુલાકાત — " + joined + ".";
                        default -> businessName + ": " + joined + ".";
                    };
                } else {
                    natural = switch (v) {
                        case 1 -> "તાજેતરમાં " + svcPhrase + businessName + " ની મુલાકાત લીધી. જગ્યાનું વાતાવરણ સારું હતું અને આખો અનુભવ આરામદાયક રહ્યો.";
                        case 2 -> businessName + " ખાતે " + (serviceName != null ? serviceName : "મુલાકાત") + " નો અનુભવ ખરેખર સારો રહ્યો. સ્ટાફનો વ્યવહાર નમ્ર હતો અને સેવા સરળ હતી.";
                        default -> "મેં " + svcPhrase + businessName + " ની મુલાકાત લીધી અને મારો અનુભવ સંતોષકારક રહ્યો. વ્યવસ્થા સ્વચ્છ હતી અને બધું સમયસર થયું.";
                    };
                    professional = switch (v) {
                        case 1 -> businessName + svc + " ખાતે મારો અનુભવ વ્યવસ્થિત અને સકારાત્મક રહ્યો. સ્ટાફનો સહયોગ પ્રશંસનીય હતો.";
                        case 2 -> businessName + " (" + (serviceName != null ? serviceName : category) + ") સાથેનો મારો અનુભવ સારો રહ્યો. સેવા સમયસર અને સ્પષ્ટ હતી.";
                        default -> "તાજેતરમાં " + businessName + svc + " ની સેવા લીધી. ટીમનો વ્યવહાર વ્યાવસાયિક અને મદદરૂપ રહ્યો.";
                    };
                    shortDraft = switch (v) {
                        case 1 -> businessName + svc + " ખાતે સરસ અને સરળ અનુભવ રહ્યો.";
                        case 2 -> "સારી સેવા અને સ્વચ્છ વાતાવરણ — " + businessName + ".";
                        default -> svcPhrase + businessName + " ની મુલાકાત સંતોષકારક રહી.";
                    };
                }
            }
            default -> {
                String svc = serviceName != null ? " for " + serviceName : "";
                String svcParen = serviceName != null ? " (" + serviceName + ")" : "";
                if (hasHighlights) {
                    natural = switch (v) {
                        case 1 -> "Stopped by " + businessName + svc + " recently. What stood out most during my visit was " + joined + ". Overall, it felt straightforward and genuine.";
                        case 2 -> "Tried " + (serviceName != null ? serviceName : businessName) + " at " + businessName + ". My takeaway from the visit: " + joined + ". Glad to share this for anyone else checking them out.";
                        default -> "I recently visited " + businessName + svc + ". My experience came down to " + joined + ", and I wanted to share a quick note from my visit.";
                    };
                    professional = switch (v) {
                        case 1 -> "Feedback from my recent visit to " + businessName + svcParen + ": " + joined + ". Everything felt clearly handled and worth noting for future visitors.";
                        case 2 -> "Sharing a brief summary of my experience with " + businessName + svc + ". Key highlights from my visit include " + joined + ".";
                        default -> "After visiting " + businessName + svcParen + ", my main observations were " + joined + ". Hope this review helps others know what to expect.";
                    };
                    shortDraft = switch (v) {
                        case 1 -> businessName + svc + ": " + joined + ".";
                        case 2 -> "Visited " + businessName + svcParen + " — " + joined + ".";
                        default -> (serviceName != null ? serviceName + " at " : "") + businessName + " — " + joined + ".";
                    };
                } else {
                    natural = switch (v) {
                        case 1 -> "Had a smooth visit to " + businessName + svc + ". The atmosphere felt welcoming, the staff was polite, and everything went as expected.";
                        case 2 -> "Stopped by " + businessName + svc + " recently and really enjoyed the experience. Clean space, attentive team, and easy to recommend.";
                        default -> "Visited " + businessName + svc + " and came away pleased with the overall experience. Good service and a comfortable environment throughout.";
                    };
                    professional = switch (v) {
                        case 1 -> "My experience at " + businessName + svcParen + " was well-organized and dependable. The team remained courteous and helpful during my visit.";
                        case 2 -> "I recently used " + businessName + svc + " and found the service timely, clear, and well-presented. A reliable local " + category.toLowerCase() + ".";
                        default -> "Overall, my visit to " + businessName + svcParen + " met expectations. Clean surroundings, respectful staff, and smooth handling from start to finish.";
                    };
                    shortDraft = switch (v) {
                        case 1 -> "Smooth, pleasant visit to " + businessName + svc + ". Polite staff and great vibe.";
                        case 2 -> "Good experience at " + businessName + svcParen + " — clean, timely, and welcoming.";
                        default -> "Reliable service and comfortable experience at " + businessName + svc + ".";
                    };
                }
            }
        }

        return new DraftResult(
                "MOCK_FALLBACK",
                usedFallbackAfterError ? "local-smart-generator (fallback)" : "local-smart-generator",
                usedFallbackAfterError,
                natural,
                professional,
                shortDraft
        );
    }

    private DraftResult buildRewrittenDrafts(
            String businessName, String serviceName, String lang, String rawFeedback, boolean usedFallbackAfterError
    ) {
        String sentence = ensureTerminalPunctuation(rawFeedback);
        String trimmedNoDot = rawFeedback.replaceAll("[.!?।]+$", "").trim();

        String natural;
        String professional;
        String shortDraft;

        switch (lang) {
            case "hi" -> {
                String serviceHi = serviceName != null ? " (" + serviceName + " के लिए)" : "";
                natural = "मैंने हाल ही में " + businessName + " की विज़िट की" + serviceHi + "। मेरा अनुभव कुछ ऐसा रहा: " + sentence;
                professional = businessName + serviceHi + " में अपनी विज़िट के बारे में मेरा ईमानदार फीडबैक: " + sentence;
                shortDraft = (serviceName != null ? serviceName + " — " : "") + businessName + ": " + trimmedNoDot + "।";
            }
            case "gu" -> {
                String serviceGu = serviceName != null ? " (" + serviceName + " માટે)" : "";
                natural = "મેં તાજેતરમાં " + businessName + " ની મુલાકાત લીધી" + serviceGu + ". મારો અનુભવ આ મુજબ રહ્યો: " + sentence;
                professional = businessName + serviceGu + " ખાતેની મારી મુલાકાત અંગેનો પ્રતિભાવ: " + sentence;
                shortDraft = (serviceName != null ? serviceName + " — " : "") + businessName + ": " + trimmedNoDot + ".";
            }
            default -> {
                String serviceEn = serviceName != null ? " for " + serviceName : "";
                natural = "I recently visited " + businessName + serviceEn + ". Here is how my experience went: " + sentence;
                professional = "Feedback regarding my visit to " + businessName + serviceEn + ": " + sentence;
                shortDraft = (serviceName != null ? serviceName + " at " : "") + businessName + ": " + sentence;
            }
        }

        return new DraftResult(
                "MOCK_FALLBACK",
                usedFallbackAfterError ? "local-honest-rewriter (fallback)" : "local-honest-rewriter",
                usedFallbackAfterError,
                natural,
                professional,
                shortDraft
        );
    }

    private String formatHighlightList(List<String> highlights, String lang) {
        List<String> lowered = highlights.stream().map(h -> h.trim().toLowerCase()).toList();
        if (lowered.size() == 1) return lowered.get(0);
        String conj = switch (lang) {
            case "hi" -> " और ";
            case "gu" -> " અને ";
            default -> " and ";
        };
        if (lowered.size() == 2) return lowered.get(0) + conj + lowered.get(1);
        return String.join(", ", lowered.subList(0, lowered.size() - 1)) + conj + lowered.get(lowered.size() - 1);
    }

    private String ensureTerminalPunctuation(String text) {
        String clean = text.trim();
        if (clean.endsWith(".") || clean.endsWith("!") || clean.endsWith("?") || clean.endsWith("।")) {
            return clean;
        }
        return clean + ".";
    }

    private String normalizeLanguage(String code) {
        if (code == null) return "en";
        return switch (code.trim().toLowerCase()) {
            case "hi" -> "hi";
            case "gu" -> "gu";
            default -> "en";
        };
    }

    public record DraftResult(
            String provider,
            String model,
            boolean usedFallback,
            String natural,
            String professional,
            String shortDraft
    ) {}
}
