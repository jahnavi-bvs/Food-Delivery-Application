package com.fooddelivery.fooddelivery.service;

import com.fooddelivery.fooddelivery.dto.FoodRequest;
import com.fooddelivery.fooddelivery.entity.Category;
import com.fooddelivery.fooddelivery.entity.Food;
import com.fooddelivery.fooddelivery.entity.Restaurant;
import com.fooddelivery.fooddelivery.exception.BadRequestException;
import com.fooddelivery.fooddelivery.exception.ConflictException;
import com.fooddelivery.fooddelivery.exception.ResourceNotFoundException;
import com.fooddelivery.fooddelivery.repository.CategoryRepository;
import com.fooddelivery.fooddelivery.repository.FoodRepository;
import com.fooddelivery.fooddelivery.repository.OrderItemRepository;
import com.fooddelivery.fooddelivery.repository.RestaurantRepository;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class FoodService {

    private final FoodRepository foodRepository;
    private final RestaurantRepository restaurantRepository;
    private final CategoryRepository categoryRepository;
    private final OrderItemRepository orderItemRepository;

    public FoodService(
            FoodRepository foodRepository,
            RestaurantRepository restaurantRepository,
            CategoryRepository categoryRepository,
            OrderItemRepository orderItemRepository) {

        this.foodRepository = foodRepository;
        this.restaurantRepository = restaurantRepository;
        this.categoryRepository = categoryRepository;
        this.orderItemRepository = orderItemRepository;
    }

    // Add food
    public Food addFood(Long restaurantId, Long categoryId, FoodRequest request) {

        Food food = new Food();
        applyDetails(food, request);
        food.setAvailable(request.getAvailable() == null || request.getAvailable());
        food.setRestaurant(findRestaurant(restaurantId));
        food.setCategory(findCategory(categoryId));

        return foodRepository.save(food);
    }

    // Get all foods
    public List<Food> getAllFoods() {
        return foodRepository.findAll();
    }

    // Phase 11.1 - Search food by name
    public List<Food> searchFoodByName(String name) {
        return foodRepository.findByNameContainingIgnoreCase(name);
    }

    // Phase 11.2 - Filter food by category
    public List<Food> filterByCategory(Long categoryId) {

        categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Category not found with id: " + categoryId
                        ));

        return foodRepository.findByCategoryId(categoryId);
    }

    // Phase 11.6 - Combined Search + Filters + Sorting
    public List<Food> filterFoods(
            String name,
            Long categoryId,
            Double minPrice,
            Double maxPrice,
            Boolean available,
            String sort) {

        // Start with a condition that matches all foods
        Specification<Food> specification =
                (root, query, criteriaBuilder) ->
                        criteriaBuilder.conjunction();

        // Search by food name
        if (name != null && !name.trim().isEmpty()) {

            specification = specification.and(
                    (root, query, criteriaBuilder) ->
                            criteriaBuilder.like(
                                    criteriaBuilder.lower(
                                            root.get("name")
                                    ),
                                    "%" + name.toLowerCase() + "%"
                            )
            );
        }

        // Filter by category
        if (categoryId != null) {

            categoryRepository.findById(categoryId)
                    .orElseThrow(() ->
                            new ResourceNotFoundException(
                                    "Category not found with id: " + categoryId
                            ));

            specification = specification.and(
                    (root, query, criteriaBuilder) ->
                            criteriaBuilder.equal(
                                    root.get("category").get("id"),
                                    categoryId
                            )
            );
        }

        // Filter by minimum price
        if (minPrice != null) {

            specification = specification.and(
                    (root, query, criteriaBuilder) ->
                            criteriaBuilder.greaterThanOrEqualTo(
                                    root.get("price"),
                                    minPrice
                            )
            );
        }

        // Filter by maximum price
        if (maxPrice != null) {

            specification = specification.and(
                    (root, query, criteriaBuilder) ->
                            criteriaBuilder.lessThanOrEqualTo(
                                    root.get("price"),
                                    maxPrice
                            )
            );
        }

        // Filter by availability
        if (available != null) {

            specification = specification.and(
                    (root, query, criteriaBuilder) ->
                            criteriaBuilder.equal(
                                    root.get("available"),
                                    available
                            )
            );
        }

        // Sorting
        Sort sortOrder = Sort.unsorted();

        if (sort != null && !sort.trim().isEmpty()) {

            if (sort.equalsIgnoreCase("asc")) {

                sortOrder = Sort.by(
                        Sort.Direction.ASC,
                        "price"
                );

            } else if (sort.equalsIgnoreCase("desc")) {

                sortOrder = Sort.by(
                        Sort.Direction.DESC,
                        "price"
                );

            } else {

                throw new BadRequestException(
                        "Invalid sort value. Use 'asc' or 'desc'"
                );
            }
        }

        return foodRepository.findAll(
                specification,
                sortOrder
        );
    }

    // Get food by ID
    public Food getFoodById(Long id) {

        return foodRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Food not found with id: " + id
                        ));
    }

    // Update food (restaurant / category can optionally be changed)
    public Food updateFood(Long id, FoodRequest request, Long restaurantId, Long categoryId) {

        Food food = getFoodById(id);

        applyDetails(food, request);

        if (request.getAvailable() != null) {
            food.setAvailable(request.getAvailable());
        }

        if (restaurantId != null) {
            food.setRestaurant(findRestaurant(restaurantId));
        }

        if (categoryId != null) {
            food.setCategory(findCategory(categoryId));
        }

        return foodRepository.save(food);
    }

    // Delete food
    public void deleteFood(Long id) {

        Food food = getFoodById(id);

        // Ordered foods are part of order history and cannot be removed
        if (orderItemRepository.existsByFoodId(id)) {
            throw new ConflictException(
                    "This food appears in existing orders and cannot be deleted. Mark it as unavailable instead.");
        }

        foodRepository.delete(food);
    }

    private void applyDetails(Food food, FoodRequest request) {
        food.setName(request.getName().trim());
        food.setDescription(request.getDescription() == null ? null : request.getDescription().trim());
        food.setPrice(request.getPrice());
        food.setImageUrl(request.getImageUrl() == null || request.getImageUrl().isBlank()
                ? null : request.getImageUrl().trim());
        if (request.getVeg() != null) {
            food.setVeg(request.getVeg());
        }
    }

    private Restaurant findRestaurant(Long restaurantId) {
        return restaurantRepository.findById(restaurantId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Restaurant not found with id: " + restaurantId
                        ));
    }

    private Category findCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Category not found with id: " + categoryId
                        ));
    }
}