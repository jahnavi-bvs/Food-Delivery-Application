package com.fooddelivery.fooddelivery.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {

    @GetMapping("/api/test")
    public String test() {
        return "JWT authentication successful";
    }

    @GetMapping("/api/customer/test")
    @PreAuthorize("hasRole('CUSTOMER')")
    public String customerTest() {
        return "Customer access successful";
    }

    @GetMapping("/api/admin/test")
    @PreAuthorize("hasRole('ADMIN')")
    public String adminTest() {
        return "Admin access successful";
    }
}