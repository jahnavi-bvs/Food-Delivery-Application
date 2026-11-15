package com.fooddelivery.fooddelivery.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "restaurants")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Restaurant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private String address;

    private String phone;

    private String description;

    private boolean active;

    // ---- Storefront details (nullable, added columns) ----

    @jakarta.persistence.Column(length = 1000)
    private String imageUrl;

    // Comma separated, e.g. "North Indian, Tandoor"
    private String cuisines;

    // Estimated delivery time in minutes, set by the admin
    private Integer deliveryTime;
}