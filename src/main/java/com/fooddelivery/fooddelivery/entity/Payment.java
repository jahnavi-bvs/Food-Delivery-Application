package com.fooddelivery.fooddelivery.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Double amount;

    private String paymentMethod;

    // CREATED -> SUCCESS | FAILED (FAILED can move back to CREATED on retry)
    private String paymentStatus;

    private LocalDateTime paymentDate;

    @OneToOne
    @JoinColumn(name = "order_id")
    @JsonIgnoreProperties({"items", "user"})
    private Order order;

    // ---- Razorpay gateway details (nullable, added columns) ----

    private String gateway;

    private String razorpayOrderId;

    private String razorpayPaymentId;

    @JsonIgnore
    private String razorpaySignature;

    private String currency;

    @Column(length = 500)
    private String failureReason;

    private LocalDateTime updatedAt;
}
