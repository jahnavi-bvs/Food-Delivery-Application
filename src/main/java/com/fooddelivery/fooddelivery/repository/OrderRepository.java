
package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByUserIdOrderByOrderDateDesc(Long userId);

    List<Order> findAllByOrderByOrderDateDesc();

    boolean existsByAddressId(Long addressId);

    // TiDB-compatible row lock for payment processing
    @Query(
            value = "SELECT * FROM orders WHERE id = :id FOR UPDATE",
            nativeQuery = true
    )
    Optional<Order> findByIdForUpdate(@Param("id") Long id);
}
