package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // payments.order_id is UNIQUE: one payment record per order, reused across retries
    Optional<Payment> findByOrderId(Long orderId);

    Optional<Payment> findByRazorpayOrderId(String razorpayOrderId);

    boolean existsByOrderIdAndPaymentStatus(Long orderId, String paymentStatus);

    @Query("select p from Payment p where p.order.id in :orderIds")
    List<Payment> findByOrderIds(Collection<Long> orderIds);
}
