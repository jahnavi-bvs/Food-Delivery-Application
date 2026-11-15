package com.fooddelivery.fooddelivery.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AddressRequest {

    @NotBlank(message = "House / flat number is required")
    @Size(max = 100, message = "House number must be at most 100 characters")
    private String houseNumber;

    @NotBlank(message = "Street is required")
    @Size(max = 200, message = "Street must be at most 200 characters")
    private String street;

    @NotBlank(message = "City is required")
    @Size(max = 100, message = "City must be at most 100 characters")
    private String city;

    @NotBlank(message = "State is required")
    @Size(max = 100, message = "State must be at most 100 characters")
    private String state;

    @NotBlank(message = "Pincode is required")
    @Pattern(regexp = "^[0-9]{6}$", message = "Pincode must be 6 digits")
    private String pincode;

    @Size(max = 200, message = "Landmark must be at most 200 characters")
    private String landmark;
}
