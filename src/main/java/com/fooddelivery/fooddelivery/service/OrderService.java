
package com.fooddelivery.fooddelivery.service;

import com.fooddelivery.fooddelivery.entity.Address;
import com.fooddelivery.fooddelivery.entity.Cart;
import com.fooddelivery.fooddelivery.entity.CartItem;
import com.fooddelivery.fooddelivery.entity.Food;
import com.fooddelivery.fooddelivery.entity.Order;
import com.fooddelivery.fooddelivery.entity.OrderItem;
import com.fooddelivery.fooddelivery.entity.Payment;
import com.fooddelivery.fooddelivery.entity.User;
import com.fooddelivery.fooddelivery.exception.BadRequestException;
import com.fooddelivery.fooddelivery.exception.ConflictException;
import com.fooddelivery.fooddelivery.exception.ForbiddenException;
import com.fooddelivery.fooddelivery.exception.ResourceNotFoundException;
import com.fooddelivery.fooddelivery.repository.AddressRepository;
import com.fooddelivery.fooddelivery.repository.CartItemRepository;
import com.fooddelivery.fooddelivery.repository.CartRepository;
import com.fooddelivery.fooddelivery.repository.OrderItemRepository;
import com.fooddelivery.fooddelivery.repository.OrderRepository;
import com.fooddelivery.fooddelivery.repository.PaymentRepository;
import com.fooddelivery.fooddelivery.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class OrderService {

    public static final String STATUS_PLACED = "PLACED";
    public static final String STATUS_CONFIRMED = "CONFIRMED";

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final PaymentRepository paymentRepository;

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            UserRepository userRepository,
            AddressRepository addressRepository,
            PaymentRepository paymentRepository) {

        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.paymentRepository = paymentRepository;
    }

    // CREATE ORDER FROM CART
    @Transactional
    public Order createOrder(String email, Long addressId) {

        // Find user
        User user = findUser(email);

        // Find selected address
        Address address = addressRepository.findById(addressId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Address not found"));

        // Make sure address belongs to logged-in user
        if (address.getUser() == null ||
                !address.getUser().getId().equals(user.getId())) {

            throw new ForbiddenException(
                    "Address does not belong to this user");
        }

        // Lock cart using TiDB-compatible native SQL
        Cart cart = cartRepository.findByUserForUpdate(user.getId())
                .orElseThrow(() ->
                        new BadRequestException("Cart is empty"));

        // Lock cart items using TiDB-compatible native SQL
        List<CartItem> cartItems =
                cartItemRepository.findByCartForUpdate(cart.getId());

        // Check empty cart
        if (cartItems.isEmpty()) {
            throw new BadRequestException("Cart is empty");
        }

        // Re-validate every item against the current menu
        for (CartItem cartItem : cartItems) {

            Food food = cartItem.getFood();

            if (food == null || !food.isAvailable()) {
                throw new BadRequestException(
                        (food != null ? food.getName() : "An item") +
                                " is no longer available. Please remove it from your cart.");
            }

            if (food.getRestaurant() != null &&
                    !food.getRestaurant().isActive()) {

                throw new BadRequestException(
                        food.getRestaurant().getName() +
                                " is not accepting orders right now.");
            }
        }

        // Create order
        Order order = new Order();

        order.setUser(user);
        order.setAddress(address);
        order.setStatus(STATUS_PLACED);
        order.setOrderDate(LocalDateTime.now());

        // Calculate total amount from current menu prices
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (CartItem cartItem : cartItems) {

            BigDecimal itemTotal =
                    BigDecimal.valueOf(cartItem.getFood().getPrice())
                            .multiply(BigDecimal.valueOf(cartItem.getQuantity()));

            totalAmount = totalAmount.add(itemTotal);
        }

        order.setTotalAmount(
                totalAmount.setScale(2, RoundingMode.HALF_UP).doubleValue());

        // Save order
        Order savedOrder = orderRepository.save(order);

        // Create order items
        List<OrderItem> orderItems = new ArrayList<>();

        for (CartItem cartItem : cartItems) {

            OrderItem orderItem = new OrderItem();

            orderItem.setOrder(savedOrder);
            orderItem.setFood(cartItem.getFood());
            orderItem.setQuantity(cartItem.getQuantity());
            orderItem.setPrice(cartItem.getFood().getPrice());

            orderItems.add(orderItemRepository.save(orderItem));
        }

        savedOrder.setItems(orderItems);
        savedOrder.setPaymentStatus("PENDING");

        // Clear cart after order creation
        cartItemRepository.deleteAll(cartItems);

        return savedOrder;
    }

    // VIEW MY ORDERS (newest first)
    public List<Order> getOrders(String email) {

        User user = findUser(email);

        return withPaymentStatus(
                orderRepository.findByUserIdOrderByOrderDateDesc(user.getId()));
    }

    // VIEW MY ORDER BY ID
    public Order getOrderById(String email, Long orderId) {

        User user = findUser(email);

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Order not found"));

        // Make sure order belongs to logged-in user
        if (!order.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException(
                    "Order does not belong to this user");
        }

        return withPaymentStatus(order);
    }

    // ---------------- ADMIN ----------------

    public List<Order> getAllOrders() {
        return withPaymentStatus(
                orderRepository.findAllByOrderByOrderDateDesc());
    }

    public Order getOrderForAdmin(Long orderId) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Order not found"));

        return withPaymentStatus(order);
    }

    // Admin status update
    @Transactional
    public Order updateStatusAsAdmin(Long orderId, String status) {

        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Order not found"));

        // Validate order status
        if (!STATUS_PLACED.equals(status) &&
                !STATUS_CONFIRMED.equals(status)) {

            throw new BadRequestException(
                    "Invalid order status. Allowed values: PLACED, CONFIRMED");
        }

        boolean paid = paymentRepository.existsByOrderIdAndPaymentStatus(
                orderId, PaymentService.STATUS_SUCCESS);

        if (STATUS_CONFIRMED.equals(status) && !paid) {
            throw new ConflictException(
                    "Order cannot be confirmed until its payment has been verified");
        }

        if (STATUS_PLACED.equals(status) && paid) {
            throw new ConflictException(
                    "This order has a verified payment and must remain CONFIRMED");
        }

        order.setStatus(status);

        return withPaymentStatus(orderRepository.save(order));
    }

    // ---------------- HELPERS ----------------

    private Order withPaymentStatus(Order order) {

        order.setPaymentStatus(
                paymentRepository.findByOrderId(order.getId())
                        .map(Payment::getPaymentStatus)
                        .orElse("PENDING"));

        return order;
    }

    private List<Order> withPaymentStatus(List<Order> orders) {

        if (orders.isEmpty()) {
            return orders;
        }

        Map<Long, String> statusByOrder = paymentRepository
                .findByOrderIds(
                        orders.stream().map(Order::getId).toList())
                .stream()
                .collect(Collectors.toMap(
                        p -> p.getOrder().getId(),
                        Payment::getPaymentStatus,
                        (a, b) -> a));

        orders.forEach(order ->
                order.setPaymentStatus(
                        statusByOrder.getOrDefault(order.getId(), "PENDING")));

        return orders;
    }

    private User findUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found"));
    }
}
