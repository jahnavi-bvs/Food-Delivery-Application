package com.fooddelivery.fooddelivery.payment;

import com.fooddelivery.fooddelivery.exception.PaymentGatewayException;
import com.fooddelivery.fooddelivery.exception.ServiceUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Supplier;

/**
 * Minimal Razorpay REST client (Orders + Payments APIs) and signature verification.
 * Credentials come from configuration / environment variables only.
 */
@Component
public class RazorpayClient {

    private static final Logger log = LoggerFactory.getLogger(RazorpayClient.class);

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
            new ParameterizedTypeReference<>() {
            };

    private final String keyId;
    private final String keySecret;
    private final String currency;
    private final RestClient restClient;

    public RazorpayClient(@Value("${razorpay.key-id:}") String keyId,
                          @Value("${razorpay.key-secret:}") String keySecret,
                          @Value("${razorpay.currency:INR}") String currency,
                          @Value("${razorpay.base-url:https://api.razorpay.com/v1}") String baseUrl) {

        this.keyId = keyId == null ? "" : keyId.trim();
        this.keySecret = keySecret == null ? "" : keySecret.trim();
        this.currency = currency;

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(10_000);
        requestFactory.setReadTimeout(20_000);

        String basicAuth = Base64.getEncoder().encodeToString(
                (this.keyId + ":" + this.keySecret).getBytes(StandardCharsets.UTF_8));

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Basic " + basicAuth)
                .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .build();

        if (!isConfigured()) {
            log.warn("Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable payments.");
        }
    }

    public boolean isConfigured() {
        return !keyId.isEmpty() && !keySecret.isEmpty();
    }

    public void requireConfigured() {
        if (!isConfigured()) {
            throw new ServiceUnavailableException(
                    "Online payment is not configured on the server yet. Please try again later.");
        }
    }

    public String getKeyId() {
        return keyId;
    }

    public String getCurrency() {
        return currency;
    }

    // POST /orders
    public Map<String, Object> createOrder(long amountInPaise, String receipt, Map<String, String> notes) {

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("amount", amountInPaise);
        body.put("currency", currency);
        body.put("receipt", receipt);
        body.put("notes", notes);

        return call(() -> restClient.post()
                .uri("/orders")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(MAP_TYPE));
    }

    // GET /orders/{id}
    public Map<String, Object> fetchOrder(String razorpayOrderId) {
        return call(() -> restClient.get()
                .uri("/orders/{id}", razorpayOrderId)
                .retrieve()
                .body(MAP_TYPE));
    }

    // GET /orders/{id}/payments
    public Map<String, Object> fetchOrderPayments(String razorpayOrderId) {
        return call(() -> restClient.get()
                .uri("/orders/{id}/payments", razorpayOrderId)
                .retrieve()
                .body(MAP_TYPE));
    }

    // GET /payments/{id}
    public Map<String, Object> fetchPayment(String razorpayPaymentId) {
        return call(() -> restClient.get()
                .uri("/payments/{id}", razorpayPaymentId)
                .retrieve()
                .body(MAP_TYPE));
    }

    // POST /payments/{id}/capture (only needed if auto-capture is disabled on the account)
    public Map<String, Object> capturePayment(String razorpayPaymentId, long amountInPaise) {

        Map<String, Object> body = Map.of("amount", amountInPaise, "currency", currency);

        return call(() -> restClient.post()
                .uri("/payments/{id}/capture", razorpayPaymentId)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(MAP_TYPE));
    }

    /**
     * Verifies the checkout signature:
     * HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret)
     */
    public boolean isSignatureValid(String razorpayOrderId, String razorpayPaymentId, String signature) {

        if (!isConfigured() || signature == null) {
            return false;
        }

        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(
                    (razorpayOrderId + "|" + razorpayPaymentId).getBytes(StandardCharsets.UTF_8));
            String expected = HexFormat.of().formatHex(digest);

            // Constant-time comparison
            return MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    signature.trim().getBytes(StandardCharsets.UTF_8));

        } catch (Exception e) {
            log.error("Unable to compute Razorpay signature", e);
            return false;
        }
    }

    private Map<String, Object> call(Supplier<Map<String, Object>> request) {

        requireConfigured();

        try {
            Map<String, Object> response = request.get();
            if (response == null) {
                throw new PaymentGatewayException("Empty response from payment gateway");
            }
            return response;

        } catch (RestClientResponseException e) {
            log.warn("Razorpay API error {}: {}", e.getStatusCode().value(), e.getResponseBodyAsString());
            if (e.getStatusCode().value() == 401) {
                throw new PaymentGatewayException("Payment gateway rejected the server credentials");
            }
            throw new PaymentGatewayException("Payment gateway error. Please try again.");

        } catch (ResourceAccessException e) {
            log.warn("Razorpay unreachable: {}", e.getMessage());
            throw new PaymentGatewayException("Payment gateway is unreachable. Please try again.");
        }
    }
}
