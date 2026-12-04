package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.Cart;
import com.fooddelivery.fooddelivery.entity.CartItem;
import com.fooddelivery.fooddelivery.entity.Food;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    Optional<CartItem> findByCartAndFood(Cart cart, Food food);  //checks whether item exists and duplicates it

    List<CartItem> findByCartOrderByIdAsc(Cart cart);

    // Locking read: always sees the latest committed rows (not the transaction snapshot)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select ci from CartItem ci where ci.cart = :cart order by ci.id")
    List<CartItem> findByCartForUpdate(@Param("cart") Cart cart);

}
