package com.fooddelivery.fooddelivery.controller;

import com.fooddelivery.fooddelivery.dto.PaymentFailureRequest;
import com.fooddelivery.fooddelivery.dto.PaymentVerificationRequest;
import com.fooddelivery.fooddelivery.dto.RazorpayOrderResponse;
import com.fooddelivery.fooddelivery.entity.Payment;
import com.fooddelivery.fooddelivery.exception.GoneException;
import com.fooddelivery.fooddelivery.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private static final String USE_GATEWAY_MESSAGE =
            "This endpoint is disabled. Payments must go through verified Razorpay checkout: " +
                    "POST /api/payments/razorpay/order, then POST /api/payments/razorpay/verify.";

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // ---------------- Razorpay flow ----------------

    // Step 1: create (or reuse) a Razorpay order for the customer's order
    @PostMapping("/razorpay/order")
    public RazorpayOrderResponse createRazorpayOrder(
            Authentication authentication,
            @RequestParam Long orderId) {

        return paymentService.createRazorpayOrder(authentication.getName(), orderId);
    }

    // Step 2: verify the checkout result -> SUCCESS + order CONFIRMED
    @PostMapping("/razorpay/verify")
    public Payment verifyPayment(
            Authentication authentication,
            @Valid @RequestBody PaymentVerificationRequest request) {

        return paymentService.verifyPayment(authentication.getName(), request);
    }

    // Checkout dismissed / payment failed -> FAILED, order stays PLACED
    @PostMapping("/razorpay/failure")
    public Payment recordFailure(
            Authentication authentication,
            @Valid @RequestBody PaymentFailureRequest request) {

        return paymentService.recordFailure(authentication.getName(), request);
    }

    // Lets the frontend know whether online payment is available
    @GetMapping("/config")
    public Map<String, Object> paymentConfig() {
        return Map.of(
                "gateway", "RAZORPAY",
                "enabled", paymentService.isGatewayConfigured()
        );
    }

    // ---------------- Queries ----------------

    // VIEW PAYMENT FOR AN ORDER
    @GetMapping("/order/{orderId}")
    public Payment getPaymentByOrder(
            Authentication authentication,
            @PathVariable Long orderId) {

        return paymentService.getPaymentByOrder(orderId, authentication.getName(), isAdmin(authentication));
    }

    // VIEW PAYMENT BY ID
    @GetMapping("/{paymentId}")
    public Payment getPaymentById(
            Authentication authentication,
            @PathVariable Long paymentId) {

        return paymentService.getPaymentById(paymentId, authentication.getName(), isAdmin(authentication));
    }

    // ---------------- Legacy endpoints (disabled) ----------------

    // CREATE PAYMENT - previously marked every payment SUCCESS without a gateway
    @PostMapping
    public Payment createPayment(
            @RequestParam(required = false) Long orderId,
            @RequestParam(required = false) Double amount,
            @RequestParam(required = false) String paymentMethod) {

        throw new GoneException(USE_GATEWAY_MESSAGE);
    }

    // UPDATE PAYMENT STATUS - previously allowed any user to set SUCCESS
    @PutMapping("/{paymentId}/status")
    public Payment updatePaymentStatus(
            @PathVariable Long paymentId,
            @RequestParam(required = false) String status) {

        throw new GoneException(USE_GATEWAY_MESSAGE);
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
