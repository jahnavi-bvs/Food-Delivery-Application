package com.fooddelivery.fooddelivery.repository;

import com.fooddelivery.fooddelivery.dto.ReviewSummary;
import com.fooddelivery.fooddelivery.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    Optional<Review> findByUserIdAndFoodId(Long userId, Long foodId);

    List<Review> findByFoodIdOrderByReviewDateDesc(Long foodId);

    List<Review> findByUserIdOrderByReviewDateDesc(Long userId);

    @Query("select new com.fooddelivery.fooddelivery.dto.ReviewSummary(r.food.id, avg(r.rating), count(r)) " +
            "from Review r group by r.food.id")
    List<ReviewSummary> summarizeByFood();
}
