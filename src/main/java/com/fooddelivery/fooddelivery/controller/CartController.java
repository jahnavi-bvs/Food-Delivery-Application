package com.fooddelivery.fooddelivery.controller;

import com.fooddelivery.fooddelivery.entity.CartItem;
import com.fooddelivery.fooddelivery.service.CartService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @PostMapping("/add")
    public CartItem addToCart(
            Authentication authentication,
            @RequestParam Long foodId,
            @RequestParam Integer quantity) {

        String email = authentication.getName();

        return cartService.addToCart(email, foodId, quantity);
    }

    @GetMapping
    public List<CartItem> getCart(
            Authentication authentication) {

        String email = authentication.getName();

        return cartService.getCart(email);
    }

    @PutMapping("/update/{itemId}")
    public CartItem updateQuantity(
            Authentication authentication,
            @PathVariable Long itemId,
            @RequestParam Integer quantity) {

        String email = authentication.getName();

        return cartService.updateQuantity(email, itemId, quantity);
    }

    @DeleteMapping("/remove/{itemId}")
    public String removeItem(
            Authentication authentication,
            @PathVariable Long itemId) {

        String email = authentication.getName();

        return cartService.removeItem(email, itemId);
    }

    @DeleteMapping("/clear")
    public String clearCart(
            Authentication authentication) {

        String email = authentication.getName();

        return cartService.clearCart(email);
    }
}