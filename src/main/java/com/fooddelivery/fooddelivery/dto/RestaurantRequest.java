package com.fooddelivery.fooddelivery.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RestaurantRequest {

    @NotBlank(message = "Restaurant name is required")
    @Size(max = 150, message = "Restaurant name must be at most 150 characters")
    private String name;

    @Size(max = 300, message = "Address must be at most 300 characters")
    private String address;

    @Pattern(regexp = "^$|^[0-9+ -]{7,15}$", message = "Please enter a valid phone number")
    private String phone;

    @Size(max = 1000, message = "Description must be at most 1000 characters")
    private String description;

    private Boolean active;

    @Size(max = 1000, message = "Image URL must be at most 1000 characters")
    @Pattern(regexp = "^$|^https?://.+", message = "Image URL must start with http:// or https://")
    private String imageUrl;

    @Size(max = 200, message = "Cuisines must be at most 200 characters")
    private String cuisines;

    @jakarta.validation.constraints.Min(value = 5, message = "Delivery time must be at least 5 minutes")
    @jakarta.validation.constraints.Max(value = 180, message = "Delivery time must be at most 180 minutes")
    private Integer deliveryTime;
}
