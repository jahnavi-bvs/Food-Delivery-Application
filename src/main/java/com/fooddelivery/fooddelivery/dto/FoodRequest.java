package com.fooddelivery.fooddelivery.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class FoodRequest {

    @NotBlank(message = "Food name is required")
    @Size(max = 150, message = "Food name must be at most 150 characters")
    private String name;

    @Size(max = 1000, message = "Description must be at most 1000 characters")
    private String description;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "1.0", message = "Price must be at least 1")
    private Double price;

    @Size(max = 1000, message = "Image URL must be at most 1000 characters")
    private String imageUrl;

    private Boolean available;

    // true = veg, false = non-veg, null = not specified
    private Boolean veg;
}
