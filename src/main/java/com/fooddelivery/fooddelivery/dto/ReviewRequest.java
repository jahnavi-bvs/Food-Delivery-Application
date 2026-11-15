package com.fooddelivery.fooddelivery.dto;

import lombok.Data;

@Data
public class ReviewRequest {

    private int rating;

    private String comment;

    private Long userId;

    private Long foodId;
}