package com.fooddelivery.fooddelivery.controller;

import com.fooddelivery.fooddelivery.entity.Order;
import com.fooddelivery.fooddelivery.service.OrderService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// /api/admin/** is also restricted to ADMIN in SecurityConfig
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final OrderService orderService;

    public AdminController(OrderService orderService) {
        this.orderService = orderService;
    }

    // VIEW ALL ORDERS
    @GetMapping("/orders")
    public List<Order> getAllOrders() {
        return orderService.getAllOrders();
    }

    // VIEW ORDER BY ID
    @GetMapping("/orders/{orderId}")
    public Order getOrderById(
            @PathVariable Long orderId) {

        return orderService.getOrderForAdmin(orderId);
    }

    // UPDATE ORDER STATUS (PLACED / CONFIRMED - CONFIRMED requires a verified payment)
    @PutMapping("/orders/{orderId}/status")
    public Order updateOrderStatus(
            @PathVariable Long orderId,
            @RequestParam String status) {

        return orderService.updateStatusAsAdmin(orderId, status);
    }
}
