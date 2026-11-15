package com.fooddelivery.fooddelivery.service;

import com.fooddelivery.fooddelivery.entity.Cart;
import com.fooddelivery.fooddelivery.entity.CartItem;
import com.fooddelivery.fooddelivery.entity.Food;
import com.fooddelivery.fooddelivery.entity.User;
import com.fooddelivery.fooddelivery.exception.BadRequestException;
import com.fooddelivery.fooddelivery.exception.ForbiddenException;
import com.fooddelivery.fooddelivery.exception.ResourceNotFoundException;
import com.fooddelivery.fooddelivery.repository.CartItemRepository;
import com.fooddelivery.fooddelivery.repository.CartRepository;
import com.fooddelivery.fooddelivery.repository.FoodRepository;
import com.fooddelivery.fooddelivery.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CartService {

    // Upper bound per cart line to avoid accidental huge orders
    public static final int MAX_QUANTITY_PER_ITEM = 50;

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final FoodRepository foodRepository;
    private final UserRepository userRepository;

    public CartService(CartRepository cartRepository,
                       CartItemRepository cartItemRepository,
                       FoodRepository foodRepository,
                       UserRepository userRepository) {

        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.foodRepository = foodRepository;
        this.userRepository = userRepository;
    }

    // ADD TO CART
    @Transactional
    public CartItem addToCart(String email, Long foodId, Integer quantity) {

        // Quantity validation
        validateQuantity(quantity);

        // Find user
        User user = findUser(email);

        // Find food
        Food food = foodRepository.findById(foodId)
                .orElseThrow(() -> new ResourceNotFoundException("Food not found"));

        // Food availability validation
        if (!food.isAvailable()) {
            throw new BadRequestException("Food is currently unavailable");
        }

        if (food.getRestaurant() != null && !food.getRestaurant().isActive()) {
            throw new BadRequestException("This restaurant is not accepting orders right now");
        }

        // Find user's cart or create a new cart
        Cart cart = cartRepository.findByUser(user)
                .orElseGet(() -> {
                    Cart newCart = new Cart();
                    newCart.setUser(user);
                    return cartRepository.save(newCart);
                });

        // Check whether food already exists in cart
        CartItem cartItem = cartItemRepository
                .findByCartAndFood(cart, food)
                .orElse(null);

        if (cartItem != null) {

            int newQuantity = cartItem.getQuantity() + quantity;
            validateQuantity(newQuantity);

            cartItem.setQuantity(newQuantity);
            // Keep price in sync with the current menu price
            cartItem.setPrice(food.getPrice());

        } else {

            cartItem = new CartItem();

            cartItem.setCart(cart);
            cartItem.setFood(food);
            cartItem.setQuantity(quantity);
            cartItem.setPrice(food.getPrice());
        }

        return cartItemRepository.save(cartItem);
    }

    // VIEW CART - a user who has never added anything simply has an empty cart
    public List<CartItem> getCart(String email) {

        User user = findUser(email);

        return cartRepository.findByUser(user)
                .map(cartItemRepository::findByCartOrderByIdAsc)
                .orElse(List.of());
    }

    // UPDATE QUANTITY
    @Transactional
    public CartItem updateQuantity(
            String email,
            Long itemId,
            Integer quantity) {

        // Quantity validation
        validateQuantity(quantity);

        CartItem cartItem = findOwnedItem(email, itemId);

        cartItem.setQuantity(quantity);

        return cartItemRepository.save(cartItem);
    }

    // REMOVE ITEM
    @Transactional
    public String removeItem(String email, Long itemId) {

        CartItem cartItem = findOwnedItem(email, itemId);

        cartItemRepository.delete(cartItem);

        return "Cart item removed successfully";
    }

    // CLEAR CART
    @Transactional
    public String clearCart(String email) {

        User user = findUser(email);

        cartRepository.findByUser(user)
                .map(cartItemRepository::findByCartOrderByIdAsc)
                .ifPresent(cartItemRepository::deleteAll);

        return "Cart cleared successfully";
    }

    private CartItem findOwnedItem(String email, Long itemId) {

        User user = findUser(email);

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found"));

        CartItem cartItem = cartItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));

        // Make sure item belongs to user's cart
        if (!cartItem.getCart().getId().equals(cart.getId())) {
            throw new ForbiddenException(
                    "Cart item does not belong to this user");
        }

        return cartItem;
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private void validateQuantity(Integer quantity) {

        if (quantity == null || quantity <= 0) {
            throw new BadRequestException("Quantity must be greater than 0");
        }

        if (quantity > MAX_QUANTITY_PER_ITEM) {
            throw new BadRequestException(
                    "You can order at most " + MAX_QUANTITY_PER_ITEM + " of a single item");
        }
    }
}
