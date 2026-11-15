package com.fooddelivery.fooddelivery.controller;

import com.fooddelivery.fooddelivery.dto.AddressRequest;
import com.fooddelivery.fooddelivery.entity.Address;
import com.fooddelivery.fooddelivery.service.AddressService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final AddressService addressService;

    public AddressController(AddressService addressService) {
        this.addressService = addressService;
    }

    @PostMapping
    public ResponseEntity<Address> addMyAddress(
            @Valid @RequestBody AddressRequest address,
            Authentication authentication) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                addressService.addMyAddress(address, email)
        );
    }

    @GetMapping
    public ResponseEntity<List<Address>> getMyAddresses(
            Authentication authentication) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                addressService.getMyAddresses(email)
        );
    }

    // Legacy endpoints that take an arbitrary userId - restricted to ADMIN
    @PostMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Address> addAddress(
            @PathVariable Long userId,
            @Valid @RequestBody AddressRequest address) {

        return ResponseEntity.ok(
                addressService.addAddress(address, userId)
        );
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Address>> getUserAddresses(
            @PathVariable Long userId) {

        return ResponseEntity.ok(
                addressService.getUserAddresses(userId)
        );
    }

    @GetMapping("/{addressId}")
    public ResponseEntity<Address> getAddressById(
            @PathVariable Long addressId,
            Authentication authentication) {

        return ResponseEntity.ok(
                addressService.getAddressById(addressId, authentication.getName())
        );
    }

    @PutMapping("/{addressId}")
    public ResponseEntity<Address> updateAddress(
            @PathVariable Long addressId,
            @Valid @RequestBody AddressRequest address,
            Authentication authentication) {

        return ResponseEntity.ok(
                addressService.updateAddress(addressId, address, authentication.getName())
        );
    }

    @DeleteMapping("/{addressId}")
    public ResponseEntity<String> deleteAddress(
            @PathVariable Long addressId,
            Authentication authentication) {

        addressService.deleteAddress(addressId, authentication.getName());

        return ResponseEntity.ok(
                "Address deleted successfully"
        );
    }
}
