package com.quickreview.controller;

import com.quickreview.dto.AuthDtos.*;
import com.quickreview.service.AuthService;
import com.quickreview.service.GoogleBusinessAuthService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final GoogleBusinessAuthService googleAuthService;

    public AuthController(AuthService authService, GoogleBusinessAuthService googleAuthService) {
        this.authService = authService;
        this.googleAuthService = googleAuthService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/google/status")
    public ResponseEntity<GoogleAuthStatusResponse> googleStatus() {
        return ResponseEntity.ok(googleAuthService.getStatus());
    }

    @GetMapping("/google/callback")
    public void googleCallback(
            @RequestParam(value = "code", required = false) String code,
            @RequestParam(value = "error", required = false) String error,
            HttpServletResponse response
    ) throws IOException {
        String redirectUrl = googleAuthService.handleOAuthCallback(code, error);
        response.sendRedirect(redirectUrl);
    }

    @PostMapping("/google/connect")
    public ResponseEntity<AuthResponse> connectGoogleBusinessProfile(
            @Valid @RequestBody GoogleBusinessConnectRequest request
    ) {
        return ResponseEntity.ok(googleAuthService.connectGoogleBusinessProfile(request));
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> me() {
        return ResponseEntity.ok(authService.getCurrentProfile());
    }

    @PutMapping("/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(authService.updateProfile(request));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }
}
