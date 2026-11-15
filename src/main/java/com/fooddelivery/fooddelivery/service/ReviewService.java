package com.fooddelivery.fooddelivery.service;

import com.fooddelivery.fooddelivery.dto.ReviewSummary;
import com.fooddelivery.fooddelivery.entity.Food;
import com.fooddelivery.fooddelivery.entity.Review;
import com.fooddelivery.fooddelivery.entity.User;
import com.fooddelivery.fooddelivery.exception.BadRequestException;
import com.fooddelivery.fooddelivery.exception.ConflictException;
import com.fooddelivery.fooddelivery.exception.ForbiddenException;
import com.fooddelivery.fooddelivery.exception.ResourceNotFoundException;
import com.fooddelivery.fooddelivery.repository.FoodRepository;
import com.fooddelivery.fooddelivery.repository.OrderItemRepository;
import com.fooddelivery.fooddelivery.repository.ReviewRepository;
import com.fooddelivery.fooddelivery.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReviewService {

    public static final int MAX_COMMENT_LENGTH = 500;

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final FoodRepository foodRepository;
    private final OrderItemRepository orderItemRepository;

    public ReviewService(ReviewRepository reviewRepository,
                         UserRepository userRepository,
                         FoodRepository foodRepository,
                         OrderItemRepository orderItemRepository) {

        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.foodRepository = foodRepository;
        this.orderItemRepository = orderItemRepository;
    }

    // ADD REVIEW
    public Review addReview(String email,
                            Long foodId,
                            Integer rating,
                            String comment) {

        // Validate rating
        if (rating == null || rating < 1 || rating > 5) {
            throw new BadRequestException(
                    "Rating must be between 1 and 5");
        }

        // Validate comment
        if (comment == null || comment.isBlank()) {
            throw new BadRequestException("Please write a short comment");
        }

        if (comment.length() > MAX_COMMENT_LENGTH) {
            throw new BadRequestException(
                    "Comment must be at most " + MAX_COMMENT_LENGTH + " characters");
        }

        // Find user
        User user = findUser(email);

        // Find food
        Food food = findFood(foodId);

        // Check whether user has ordered this food in a paid (CONFIRMED) order
        String notAllowed = reasonCannotRate(user.getId(), food.getId());
        if (notAllowed != null) {
            throw new ForbiddenException(notAllowed);
        }

        // Check duplicate review
        if (reviewRepository.findByUserIdAndFoodId(user.getId(), food.getId()).isPresent()) {
            throw new ConflictException(
                    "You have already reviewed this food");
        }

        // Create review
        Review review = new Review();

        review.setUser(user);
        review.setFood(food);
        review.setRating(rating);
        review.setComment(comment.trim());
        review.setReviewDate(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    // GET ALL REVIEWS FOR A FOOD (newest first)
    public List<Review> getReviewsByFood(Long foodId) {

        Food food = findFood(foodId);

        return reviewRepository.findByFoodIdOrderByReviewDateDesc(food.getId());
    }

    // Average rating + count for every reviewed food
    public List<ReviewSummary> getSummary() {
        return reviewRepository.summarizeByFood();
    }

    // Whether the logged-in user may review this food (same rules as addReview)
    public Map<String, Object> getEligibility(String email, Long foodId) {

        User user = findUser(email);
        Food food = findFood(foodId);

        Map<String, Object> result = new LinkedHashMap<>();

        if (reviewRepository.findByUserIdAndFoodId(user.getId(), food.getId()).isPresent()) {
            result.put("canReview", false);
            result.put("reason", "You have already reviewed this food");
        } else {
            String reason = reasonCannotRate(user.getId(), food.getId());
            result.put("canReview", reason == null);
            result.put("reason", reason);
        }

        return result;
    }

    // Reviews of the logged-in user (newest first)
    public List<Review> getMyReviews(String email) {
        return reviewRepository.findByUserIdOrderByReviewDateDesc(findUser(email).getId());
    }

    // null = allowed. Only dishes from a paid (CONFIRMED) order can be rated.
    private String reasonCannotRate(Long userId, Long foodId) {
        if (orderItemRepository.existsByOrderUserIdAndFoodIdAndOrderStatus(userId, foodId, OrderService.STATUS_CONFIRMED)) {
            return null;
        }
        if (orderItemRepository.existsByOrderUserIdAndFoodId(userId, foodId)) {
            return "Complete the payment for your order to rate this dish";
        }
        return "Order this dish to leave a rating";
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found"));
    }

    private Food findFood(Long foodId) {
        return foodRepository.findById(foodId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Food not found"));
    }
}
