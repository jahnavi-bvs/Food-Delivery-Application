package com.fooddelivery.fooddelivery.controller;

import com.fooddelivery.fooddelivery.entity.Order;
import com.fooddelivery.fooddelivery.exception.ForbiddenException;
import com.fooddelivery.fooddelivery.service.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    // CREATE ORDER
    // The customer is always the authenticated user. The optional "email" parameter is
    // kept for backward compatibility and must match the logged-in user.
    @PostMapping("/create")
    public ResponseEntity<Order> createOrder(
            Authentication authentication,
            @RequestParam(required = false) String email,
            @RequestParam Long addressId) {

        String authenticatedEmail = authentication.getName();
        assertSameUser(authentication, email);

        return ResponseEntity.ok(
                orderService.createOrder(authenticatedEmail, addressId)
        );
    }

    // VIEW MY ORDERS
    @GetMapping("/my-orders")
    public ResponseEntity<List<Order>> getMyOrders(
            Authentication authentication) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                orderService.getOrders(email)
        );
    }

    // VIEW ALL ORDERS BY EMAIL - a customer may only query their own email, ADMIN may query anyone
    @GetMapping
    public ResponseEntity<List<Order>> getOrders(
            Authentication authentication,
            @RequestParam String email) {

        if (!isAdmin(authentication)) {
            assertSameUser(authentication, email);
        }

        return ResponseEntity.ok(
                orderService.getOrders(email)
        );
    }

    // VIEW MY ORDER BY ID
    @GetMapping("/{orderId}")
    public ResponseEntity<Order> getOrderById(
            Authentication authentication,
            @PathVariable Long orderId) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                orderService.getOrderById(email, orderId)
        );
    }

    private void assertSameUser(Authentication authentication, String email) {
        if (email != null && !email.isBlank()
                && !email.trim().equalsIgnoreCase(authentication.getName())) {
            throw new ForbiddenException("You can only access your own orders");
        }
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
