package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

}