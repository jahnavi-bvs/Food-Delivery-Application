
package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.Cart;
import com.fooddelivery.fooddelivery.entity.CartItem;
import com.fooddelivery.fooddelivery.entity.Food;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    Optional<CartItem> findByCartAndFood(Cart cart, Food food);

    List<CartItem> findByCartOrderByIdAsc(Cart cart);

    @Query(
            value = "SELECT * FROM cart_items WHERE cart_id = :cartId ORDER BY id FOR UPDATE",
            nativeQuery = true
    )
    List<CartItem> findByCartForUpdate(@Param("cartId") Long cartId);
}
