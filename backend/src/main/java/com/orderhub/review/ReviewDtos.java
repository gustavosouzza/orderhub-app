package com.orderhub.review;

import java.time.Instant;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ReviewDtos {

    private ReviewDtos() {
    }

    public record CreateReviewRequest(
            @NotNull @Min(OrderReview.MIN_RATING) @Max(OrderReview.MAX_RATING) Integer rating,
            @Size(max = 500) String comment) {
    }

    public record ReviewResponse(Long id, Long orderId, int rating, String comment, Instant createdAt,
                                 String customerName) {

        public static ReviewResponse from(OrderReview review) {
            return new ReviewResponse(review.getId(), review.getOrder().getId(), review.getRating(),
                    review.getComment(), review.getCreatedAt(), review.getCustomer().getName());
        }
    }
}
