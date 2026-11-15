package com.fooddelivery.fooddelivery.controller;

import com.fooddelivery.fooddelivery.dto.ReviewSummary;
import com.fooddelivery.fooddelivery.entity.Review;
import com.fooddelivery.fooddelivery.service.ReviewService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // ADD REVIEW
    @PostMapping("/add")
    public Review addReview(
            Authentication authentication,
            @RequestParam Long foodId,
            @RequestParam Integer rating,
            @RequestParam String comment) {

        String email = authentication.getName();

        return reviewService.addReview(
                email,
                foodId,
                rating,
                comment
        );
    }

    // GET REVIEWS FOR A FOOD (public)
    @GetMapping("/food/{foodId}")
    public List<Review> getReviewsByFood(
            @PathVariable Long foodId) {

        return reviewService.getReviewsByFood(foodId);
    }

    // AVERAGE RATING + COUNT PER FOOD (public)
    @GetMapping("/summary")
    public List<ReviewSummary> getSummary() {
        return reviewService.getSummary();
    }

    // MY REVIEWS
    @GetMapping("/mine")
    public List<Review> getMyReviews(Authentication authentication) {
        return reviewService.getMyReviews(authentication.getName());
    }

    // CAN THE LOGGED-IN USER REVIEW THIS FOOD?
    @GetMapping("/eligibility/{foodId}")
    public Map<String, Object> getEligibility(
            Authentication authentication,
            @PathVariable Long foodId) {

        return reviewService.getEligibility(authentication.getName(), foodId);
    }
}
