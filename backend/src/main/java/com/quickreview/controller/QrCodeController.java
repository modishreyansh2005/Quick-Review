package com.quickreview.controller;

import com.quickreview.dto.QrDtos.*;
import com.quickreview.service.QrCodeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/qr-codes")
public class QrCodeController {

    private final QrCodeService qrCodeService;

    public QrCodeController(QrCodeService qrCodeService) {
        this.qrCodeService = qrCodeService;
    }

    @GetMapping
    public List<QrResponse> list(@RequestParam(required = false) UUID businessId) {
        return qrCodeService.listQrCodes(businessId);
    }

    @PostMapping
    public ResponseEntity<QrResponse> create(@Valid @RequestBody CreateQrRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(qrCodeService.createQrCode(request));
    }

    @PutMapping("/{qrId}")
    public QrResponse update(@PathVariable UUID qrId, @Valid @RequestBody UpdateQrRequest request) {
        return qrCodeService.updateQrCode(qrId, request);
    }

    @PatchMapping("/{qrId}/toggle")
    public QrResponse toggle(@PathVariable UUID qrId, @RequestBody Map<String, Boolean> body) {
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        return qrCodeService.toggleQrCode(qrId, enabled);
    }

    @DeleteMapping("/{qrId}")
    public ResponseEntity<Void> delete(@PathVariable UUID qrId) {
        qrCodeService.deleteQrCode(qrId);
        return ResponseEntity.noContent().build();
    }
}
