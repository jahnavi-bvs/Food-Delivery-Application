package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.Food;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface FoodRepository
        extends JpaRepository<Food, Long>, JpaSpecificationExecutor<Food> {

    // Phase 11.1 - Search food by name
    List<Food> findByNameContainingIgnoreCase(String name);

    // Phase 11.2 - Filter food by category
    List<Food> findByCategoryId(Long categoryId);

    //before deleting a category , check if any item exsists.
    boolean existsByCategoryId(Long categoryId);

    boolean existsByRestaurantId(Long restaurantId);

}