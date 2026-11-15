package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    boolean existsByOrderUserIdAndFoodId(Long userId, Long foodId);

    // Ordered AND the order is in the given status (e.g. CONFIRMED = paid)
    boolean existsByOrderUserIdAndFoodIdAndOrderStatus(Long userId, Long foodId, String status);

    boolean existsByFoodId(Long foodId);
}
