package com.fooddelivery.fooddelivery.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CategoryRequest {

    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name must be at most 100 characters")
    private String name;

    @Size(max = 500, message = "Description must be at most 500 characters")
    private String description;

    private Boolean active;

    @Size(max = 1000, message = "Image URL must be at most 1000 characters")
    @jakarta.validation.constraints.Pattern(regexp = "^$|^https?://.+", message = "Image URL must start with http:// or https://")
    private String imageUrl;
}
