package com.orderhub.review;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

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

    /** Linha da lista de avaliações do painel admin, com o cliente e o total do pedido. */
    public record AdminReviewResponse(Long id, Long orderId, BigDecimal orderTotal, int rating, String comment,
                                      Instant createdAt, String customerName, String customerEmail) {

        public static AdminReviewResponse from(OrderReview review) {
            var customer = review.getCustomer();
            return new AdminReviewResponse(review.getId(), review.getOrder().getId(), review.getOrder().getTotal(),
                    review.getRating(), review.getComment(), review.getCreatedAt(), customer.getName(),
                    customer.getEmail());
        }
    }

    /** Média das notas e quantas avaliações cada nota recebeu (de 1 a 5). */
    public record ReviewSummary(long totalReviews, BigDecimal averageRating, Map<Integer, Long> countByRating) {
    }
}
