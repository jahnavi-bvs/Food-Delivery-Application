package com.fooddelivery.fooddelivery.service;

import com.fooddelivery.fooddelivery.dto.RestaurantRequest;
import com.fooddelivery.fooddelivery.entity.Restaurant;
import com.fooddelivery.fooddelivery.exception.ConflictException;
import com.fooddelivery.fooddelivery.exception.ResourceNotFoundException;
import com.fooddelivery.fooddelivery.repository.FoodRepository;
import com.fooddelivery.fooddelivery.repository.RestaurantRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RestaurantService {

    private final RestaurantRepository restaurantRepository;
    private final FoodRepository foodRepository;

    public RestaurantService(RestaurantRepository restaurantRepository,
                             FoodRepository foodRepository) {
        this.restaurantRepository = restaurantRepository;
        this.foodRepository = foodRepository;
    }

    public Restaurant addRestaurant(RestaurantRequest request) {
        Restaurant restaurant = new Restaurant();
        apply(restaurant, request);
        restaurant.setActive(request.getActive() == null || request.getActive());
        return restaurantRepository.save(restaurant);
    }

    public List<Restaurant> getAllRestaurants() {
        return restaurantRepository.findAll();
    }

    public Restaurant getRestaurantById(Long id) {
        return restaurantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found"));
    }

    public Restaurant updateRestaurant(Long id, RestaurantRequest request) {
        Restaurant existingRestaurant = getRestaurantById(id);

        apply(existingRestaurant, request);
        if (request.getActive() != null) {
            existingRestaurant.setActive(request.getActive());
        }

        return restaurantRepository.save(existingRestaurant);
    }

    public void deleteRestaurant(Long id) {
        Restaurant existingRestaurant = getRestaurantById(id);

        if (foodRepository.existsByRestaurantId(id)) {
            throw new ConflictException(
                    "This restaurant still has foods on its menu. Delete them first, or mark the restaurant inactive.");
        }

        restaurantRepository.delete(existingRestaurant);
    }

    private void apply(Restaurant restaurant, RestaurantRequest request) {
        restaurant.setName(request.getName().trim());
        restaurant.setAddress(request.getAddress() == null ? null : request.getAddress().trim());
        restaurant.setPhone(request.getPhone() == null || request.getPhone().isBlank() ? null : request.getPhone().trim());
        restaurant.setDescription(request.getDescription() == null ? null : request.getDescription().trim());
        restaurant.setImageUrl(request.getImageUrl() == null || request.getImageUrl().isBlank()
                ? null : request.getImageUrl().trim());
        restaurant.setCuisines(request.getCuisines() == null || request.getCuisines().isBlank()
                ? null : request.getCuisines().trim());
        restaurant.setDeliveryTime(request.getDeliveryTime());
    }
}
