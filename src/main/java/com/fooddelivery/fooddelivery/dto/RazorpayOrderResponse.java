package com.fooddelivery.fooddelivery.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Data the frontend needs to open Razorpay Checkout.
 * Never contains the key secret.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RazorpayOrderResponse {

    private Long orderId;

    private Long paymentId;

    // CREATED = ready to pay, SUCCESS = already paid (e.g. reconciled with Razorpay)
    private String paymentStatus;

    private String razorpayOrderId;

    private String keyId;

    // Amount in the smallest currency unit (paise)
    private Long amount;

    private String currency;

    private String customerName;

    private String customerEmail;

    private String customerPhone;
}
