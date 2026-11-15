package com.fooddelivery.fooddelivery.controller;

import com.fooddelivery.fooddelivery.dto.FoodRequest;
import com.fooddelivery.fooddelivery.entity.Food;
import com.fooddelivery.fooddelivery.service.FoodService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/foods")
public class FoodController {

    private final FoodService foodService;

    public FoodController(FoodService foodService) {
        this.foodService = foodService;
    }

    // Add food
    @PostMapping
    public ResponseEntity<Food> addFood(
            @RequestParam Long restaurantId,
            @RequestParam Long categoryId,
            @Valid @RequestBody FoodRequest food) {

        return ResponseEntity.ok(
                foodService.addFood(restaurantId, categoryId, food)
        );
    }

    // Get all foods
    @GetMapping
    public ResponseEntity<List<Food>> getAllFoods() {

        return ResponseEntity.ok(
                foodService.getAllFoods()
        );
    }

    // Phase 11.1 - Search food by name
    @GetMapping("/search")
    public ResponseEntity<List<Food>> searchFood(
            @RequestParam String name) {

        return ResponseEntity.ok(
                foodService.searchFoodByName(name)
        );
    }

    // Phase 11.2 - Filter food by category
    @GetMapping("/filter/category")
    public ResponseEntity<List<Food>> filterByCategory(
            @RequestParam Long categoryId) {

        return ResponseEntity.ok(
                foodService.filterByCategory(categoryId)
        );
    }

    // Phase 11.6 - Combined Search + Filters + Sorting
    @GetMapping("/filter")
    public ResponseEntity<List<Food>> filterFoods(

            @RequestParam(required = false)
            String name,

            @RequestParam(required = false)
            Long categoryId,

            @RequestParam(required = false)
            Double minPrice,

            @RequestParam(required = false)
            Double maxPrice,

            @RequestParam(required = false)
            Boolean available,

            @RequestParam(required = false)
            String sort) {

        return ResponseEntity.ok(
                foodService.filterFoods(
                        name,
                        categoryId,
                        minPrice,
                        maxPrice,
                        available,
                        sort
                )
        );
    }

    // Get food by ID
    @GetMapping("/{id}")
    public ResponseEntity<Food> getFoodById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                foodService.getFoodById(id)
        );
    }

    // Update food
    @PutMapping("/{id}")
    public ResponseEntity<Food> updateFood(
            @PathVariable Long id,
            @Valid @RequestBody FoodRequest food,
            @RequestParam(required = false) Long restaurantId,
            @RequestParam(required = false) Long categoryId) {

        return ResponseEntity.ok(
                foodService.updateFood(id, food, restaurantId, categoryId)
        );
    }

    // Delete food
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteFood(
            @PathVariable Long id) {

        foodService.deleteFood(id);

        return ResponseEntity.ok(
                "Food deleted successfully"
        );
    }
}