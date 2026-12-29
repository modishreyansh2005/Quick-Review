package com.quickreview;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.quickreview.config.DemoDataInitializer;
import com.quickreview.dto.AuthDtos.LoginRequest;
import com.quickreview.dto.AuthDtos.RegisterRequest;
import com.quickreview.dto.PublicDtos.GenerateDraftsRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.flyway.enabled=true"
})
class BackendSmokeTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthAndDemoAuthAndPublicQrFlowWork() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        // Protected route rejects anonymous requests
        mockMvc.perform(get("/api/businesses"))
                .andExpect(status().isUnauthorized());

        // Login with seeded demo credentials
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(DemoDataInitializer.DEMO_EMAIL, DemoDataInitializer.DEMO_PASSWORD)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.hasCompletedOnboarding").value(true))
                .andReturn();

        var loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String token = loginJson.get("token").asText();
        String businessId = loginJson.get("primaryBusinessId").asText();

        // Analytics returns seeded demo data
        mockMvc.perform(get("/api/analytics/businesses/" + businessId + "?days=14")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.totalQrScans").isNumber())
                .andExpect(jsonPath("$.summary.includesDemoData").value(true));

        // Public QR experience loads without auth
        mockMvc.perform(get("/api/public/qr/QRCAFE01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.businessName").value("Saffron & Bean Café"))
                .andExpect(jsonPath("$.languages.length()").value(3));

        // AI drafts generate in Gujarati with honest fallback
        mockMvc.perform(post("/api/public/qr/QRCAFE01/drafts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new GenerateDraftsRequest("test-sess-gu", null, "gu", "કોફી સરસ હતી અને સ્ટાફ નમ્ર હતો.", null, 0)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.drafts.length()").value(3));

        // New user cannot access demo user's business (strict tenant isolation!)
        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("New Owner", "other@example.com", "StrongPass@123", "Other Biz")
                        )))
                .andExpect(status().isCreated())
                .andReturn();
        String otherToken = objectMapper.readTree(regResult.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/businesses/" + businessId)
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isNotFound());
    }
}
