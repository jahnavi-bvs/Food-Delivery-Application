package com.fooddelivery.fooddelivery.service;

import com.fooddelivery.fooddelivery.dto.PaymentFailureRequest;
import com.fooddelivery.fooddelivery.dto.PaymentVerificationRequest;
import com.fooddelivery.fooddelivery.dto.RazorpayOrderResponse;
import com.fooddelivery.fooddelivery.entity.Order;
import com.fooddelivery.fooddelivery.entity.Payment;
import com.fooddelivery.fooddelivery.entity.User;
import com.fooddelivery.fooddelivery.exception.BadRequestException;
import com.fooddelivery.fooddelivery.exception.ConflictException;
import com.fooddelivery.fooddelivery.exception.ForbiddenException;
import com.fooddelivery.fooddelivery.exception.PaymentGatewayException;
import com.fooddelivery.fooddelivery.exception.ResourceNotFoundException;
import com.fooddelivery.fooddelivery.payment.RazorpayClient;
import com.fooddelivery.fooddelivery.repository.OrderRepository;
import com.fooddelivery.fooddelivery.repository.PaymentRepository;
import com.fooddelivery.fooddelivery.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

/**
 * Payment flow (Razorpay):
 * 1. createRazorpayOrder  - server creates a Razorpay order for the exact order total.
 * 2. Customer pays in Razorpay Checkout (frontend).
 * 3. verifyPayment        - server verifies the signature AND re-fetches the payment from
 *                           Razorpay (order id, amount, currency, captured status).
 *                           Only then: payment SUCCESS and order PLACED -> CONFIRMED.
 * 4. recordFailure        - payment marked FAILED, order stays PLACED, customer may retry.
 *
 * One payment row per order (payments.order_id is UNIQUE); it is reused across retries.
 * The order row is locked while a payment is processed to prevent double processing.
 */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    public static final String STATUS_CREATED = "CREATED";
    public static final String STATUS_SUCCESS = "SUCCESS";
    public static final String STATUS_FAILED = "FAILED";

    private static final String GATEWAY_RAZORPAY = "RAZORPAY";

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final RazorpayClient razorpayClient;

    public PaymentService(PaymentRepository paymentRepository,
                          OrderRepository orderRepository,
                          UserRepository userRepository,
                          RazorpayClient razorpayClient) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.razorpayClient = razorpayClient;
    }

    // ---------------------------------------------------------------------
    // 1. CREATE RAZORPAY ORDER
    // ---------------------------------------------------------------------
    @Transactional
    public RazorpayOrderResponse createRazorpayOrder(String email, Long orderId) {

        Order order = lockOrder(orderId);
        User user = findUser(email);
        assertOwner(order, user);

        Payment payment = paymentRepository.findByOrderId(orderId).orElse(null);

        // Already paid -> idempotent answer, never charge twice
        if (isPaid(order, payment)) {
            return toResponse(order, payment, user, STATUS_SUCCESS);
        }

        razorpayClient.requireConfigured();

        long amountInPaise = toPaise(order.getTotalAmount());

        // Reuse an existing Razorpay order for this order when possible
        if (payment != null && payment.getRazorpayOrderId() != null) {

            Map<String, Object> razorpayOrder = razorpayClient.fetchOrder(payment.getRazorpayOrderId());
            String razorpayOrderStatus = asString(razorpayOrder.get("status"));

            // Customer paid but verification never reached us (e.g. browser closed) -> reconcile
            if ("paid".equals(razorpayOrderStatus)) {
                Map<String, Object> capturedPayment = findCapturedPayment(payment.getRazorpayOrderId(), amountInPaise);
                if (capturedPayment != null) {
                    markSuccess(payment, order, capturedPayment, null);
                    log.info("Reconciled paid Razorpay order {} for order {}", payment.getRazorpayOrderId(), orderId);
                    return toResponse(order, payment, user, STATUS_SUCCESS);
                }
            }

            boolean sameAmount = asLong(razorpayOrder.get("amount")) == amountInPaise;
            boolean sameCurrency = razorpayClient.getCurrency().equals(asString(razorpayOrder.get("currency")));

            if (!"paid".equals(razorpayOrderStatus) && sameAmount && sameCurrency) {
                payment.setPaymentStatus(STATUS_CREATED);
                payment.setUpdatedAt(LocalDateTime.now());
                paymentRepository.save(payment);
                return toResponse(order, payment, user, STATUS_CREATED);
            }
        }

        // Create a fresh Razorpay order for the exact order total
        Map<String, Object> razorpayOrder = razorpayClient.createOrder(
                amountInPaise,
                "order_" + order.getId(),
                Map.of("appOrderId", String.valueOf(order.getId()), "customer", user.getEmail()));

        String razorpayOrderId = asString(razorpayOrder.get("id"));
        if (razorpayOrderId == null || asLong(razorpayOrder.get("amount")) != amountInPaise) {
            throw new PaymentGatewayException("Payment gateway returned an invalid order");
        }

        if (payment == null) {
            payment = new Payment();
            payment.setOrder(order);
        }

        payment.setGateway(GATEWAY_RAZORPAY);
        payment.setPaymentMethod(GATEWAY_RAZORPAY);
        payment.setAmount(order.getTotalAmount());
        payment.setCurrency(razorpayClient.getCurrency());
        payment.setPaymentStatus(STATUS_CREATED);
        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setRazorpayPaymentId(null);
        payment.setRazorpaySignature(null);
        payment.setFailureReason(null);
        payment.setPaymentDate(null);
        payment.setUpdatedAt(LocalDateTime.now());

        payment = paymentRepository.save(payment);

        return toResponse(order, payment, user, STATUS_CREATED);
    }

    // ---------------------------------------------------------------------
    // 2. VERIFY PAYMENT (signature + server-side fetch)
    // ---------------------------------------------------------------------
    // Failure states must be persisted even though an exception is returned to the client
    @Transactional(noRollbackFor = {BadRequestException.class, PaymentGatewayException.class})
    public Payment verifyPayment(String email, PaymentVerificationRequest request) {

        Order order = lockOrder(request.getOrderId());
        User user = findUser(email);
        assertOwner(order, user);

        Payment payment = paymentRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("No payment has been started for this order"));

        if (!Objects.equals(payment.getRazorpayOrderId(), request.getRazorpayOrderId())) {
            throw new BadRequestException("Payment details do not match this order");
        }

        // Idempotent: the same successful payment verified twice
        if (STATUS_SUCCESS.equals(payment.getPaymentStatus())) {
            if (Objects.equals(payment.getRazorpayPaymentId(), request.getRazorpayPaymentId())) {
                return payment;
            }
            throw new ConflictException("Order is already paid");
        }

        razorpayClient.requireConfigured();

        // a) Signature check
        if (!razorpayClient.isSignatureValid(
                request.getRazorpayOrderId(),
                request.getRazorpayPaymentId(),
                request.getRazorpaySignature())) {

            markFailed(payment, request.getRazorpayPaymentId(), "Payment signature verification failed");
            throw new BadRequestException("Payment verification failed. If money was deducted, it will be refunded by your bank.");
        }

        // b) Confirm with Razorpay that the payment really is for this order and amount
        long expectedAmount = toPaise(order.getTotalAmount());
        Map<String, Object> razorpayPayment = razorpayClient.fetchPayment(request.getRazorpayPaymentId());

        if (!request.getRazorpayOrderId().equals(asString(razorpayPayment.get("order_id")))) {
            markFailed(payment, request.getRazorpayPaymentId(), "Payment belongs to a different gateway order");
            throw new BadRequestException("Payment details do not match this order");
        }

        if (asLong(razorpayPayment.get("amount")) != expectedAmount
                || !razorpayClient.getCurrency().equals(asString(razorpayPayment.get("currency")))) {
            markFailed(payment, request.getRazorpayPaymentId(), "Paid amount does not match order total");
            throw new BadRequestException("Paid amount does not match the order total");
        }

        String status = asString(razorpayPayment.get("status"));

        // Accounts with manual capture: capture the authorized amount now
        if ("authorized".equals(status)) {
            razorpayPayment = razorpayClient.capturePayment(request.getRazorpayPaymentId(), expectedAmount);
            status = asString(razorpayPayment.get("status"));
        }

        if (!"captured".equals(status)) {
            String reason = asString(razorpayPayment.get("error_description"));
            markFailed(payment, request.getRazorpayPaymentId(),
                    reason != null ? reason : "Payment not completed (status: " + status + ")");
            throw new BadRequestException("Payment was not completed. Please try again.");
        }

        // c) Verified -> SUCCESS and order CONFIRMED
        markSuccess(payment, order, razorpayPayment, request.getRazorpaySignature());

        return payment;
    }

    // ---------------------------------------------------------------------
    // 3. RECORD FAILURE (reported by checkout: dismissed / declined)
    // ---------------------------------------------------------------------
    @Transactional
    public Payment recordFailure(String email, PaymentFailureRequest request) {

        Order order = lockOrder(request.getOrderId());
        User user = findUser(email);
        assertOwner(order, user);

        Payment payment = paymentRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("No payment has been started for this order"));

        if (!Objects.equals(payment.getRazorpayOrderId(), request.getRazorpayOrderId())) {
            throw new BadRequestException("Payment details do not match this order");
        }

        // A verified payment is never downgraded by a client report
        if (STATUS_SUCCESS.equals(payment.getPaymentStatus())) {
            return payment;
        }

        String reason = request.getReason() == null || request.getReason().isBlank()
                ? "Payment was cancelled or failed"
                : request.getReason().trim();

        markFailed(payment, request.getRazorpayPaymentId(), reason);

        return payment;
    }

    // ---------------------------------------------------------------------
    // QUERIES
    // ---------------------------------------------------------------------

    // VIEW PAYMENT BY ID - owner or admin
    public Payment getPaymentById(Long paymentId, String email, boolean isAdmin) {

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        if (!isAdmin) {
            assertOwner(payment.getOrder(), findUser(email));
        }

        return payment;
    }

    // VIEW PAYMENT FOR AN ORDER - owner or admin
    public Payment getPaymentByOrder(Long orderId, String email, boolean isAdmin) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        if (!isAdmin) {
            assertOwner(order, findUser(email));
        }

        return paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("No payment found for this order"));
    }

    public boolean isGatewayConfigured() {
        return razorpayClient.isConfigured();
    }

    // ---------------------------------------------------------------------
    // HELPERS
    // ---------------------------------------------------------------------

    private void markSuccess(Payment payment, Order order, Map<String, Object> razorpayPayment, String signature) {

        String method = asString(razorpayPayment.get("method"));

        payment.setPaymentStatus(STATUS_SUCCESS);
        payment.setGateway(GATEWAY_RAZORPAY);
        payment.setPaymentMethod(method != null ? method.toUpperCase(Locale.ROOT) : GATEWAY_RAZORPAY);
        payment.setRazorpayPaymentId(asString(razorpayPayment.get("id")));
        if (signature != null) {
            payment.setRazorpaySignature(signature);
        }
        payment.setAmount(order.getTotalAmount());
        payment.setFailureReason(null);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setUpdatedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        // Only a verified payment confirms the order
        order.setStatus(OrderService.STATUS_CONFIRMED);
        orderRepository.save(order);
    }

    private void markFailed(Payment payment, String razorpayPaymentId, String reason) {

        payment.setPaymentStatus(STATUS_FAILED);
        if (razorpayPaymentId != null && !razorpayPaymentId.isBlank()) {
            payment.setRazorpayPaymentId(razorpayPaymentId.trim());
        }
        payment.setFailureReason(reason.length() > 500 ? reason.substring(0, 500) : reason);
        payment.setUpdatedAt(LocalDateTime.now());
        paymentRepository.save(payment);
        // Order intentionally stays PLACED so the customer can retry
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> findCapturedPayment(String razorpayOrderId, long amountInPaise) {

        Object items = razorpayClient.fetchOrderPayments(razorpayOrderId).get("items");

        if (items instanceof List<?> list) {
            for (Object item : list) {
                if (item instanceof Map<?, ?> map) {
                    Map<String, Object> p = (Map<String, Object>) map;
                    if ("captured".equals(asString(p.get("status")))
                            && asLong(p.get("amount")) == amountInPaise) {
                        return p;
                    }
                }
            }
        }
        return null;
    }

    private boolean isPaid(Order order, Payment payment) {
        return (payment != null && STATUS_SUCCESS.equals(payment.getPaymentStatus()))
                || OrderService.STATUS_CONFIRMED.equals(order.getStatus());
    }

    // Locking read FIRST in the transaction: MySQL REPEATABLE READ then takes its snapshot
    // after the lock is granted, so the payment row read next is never stale.
    private Order lockOrder(Long orderId) {

        return orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
    }

    private void assertOwner(Order order, User user) {
        if (order == null || order.getUser() == null || !order.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("Order does not belong to this user");
        }
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    // Order total (rupees) -> paise. Razorpay minimum is 100 paise.
    static long toPaise(Double amount) {

        if (amount == null) {
            throw new BadRequestException("Order total is missing");
        }

        long paise = BigDecimal.valueOf(amount)
                .movePointRight(2)
                .setScale(0, RoundingMode.HALF_UP)
                .longValueExact();

        if (paise < 100) {
            throw new BadRequestException("Order total must be at least ₹1 to pay online");
        }

        return paise;
    }

    private RazorpayOrderResponse toResponse(Order order, Payment payment, User user, String status) {

        return RazorpayOrderResponse.builder()
                .orderId(order.getId())
                .paymentId(payment != null ? payment.getId() : null)
                .paymentStatus(status)
                .razorpayOrderId(payment != null ? payment.getRazorpayOrderId() : null)
                .keyId(STATUS_CREATED.equals(status) ? razorpayClient.getKeyId() : null)
                .amount(toPaise(order.getTotalAmount()))
                .currency(razorpayClient.getCurrency())
                .customerName(user.getName())
                .customerEmail(user.getEmail())
                .customerPhone(user.getPhone())
                .build();
    }

    private static String asString(Object value) {
        return value == null ? null : value.toString();
    }

    private static long asLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        if (value == null) {
            return -1;
        }
        try {
            return Long.parseLong(value.toString());
        } catch (NumberFormatException e) {
            return -1;
        }
    }
}
