package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.Cart;
import com.fooddelivery.fooddelivery.entity.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {

    Optional<Cart> findByUser(User user);

    // Row lock used during checkout so two concurrent "place order" requests
    // cannot both turn the same cart into an order
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Cart c where c.user = :user")
    Optional<Cart> findByUserForUpdate(@Param("user") User user);

}
