
package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.Cart;
import com.fooddelivery.fooddelivery.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {

    Optional<Cart> findByUser(User user);

    @Query(
            value = "SELECT * FROM carts WHERE user_id = :userId FOR UPDATE",
            nativeQuery = true
    )
    Optional<Cart> findByUserForUpdate(@Param("userId") Long userId);
}
