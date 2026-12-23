package com.orderhub.review;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

import com.orderhub.auth.AuthUser;
import com.orderhub.common.BusinessException;
import com.orderhub.common.NotFoundException;
import com.orderhub.common.PageResponse;
import com.orderhub.order.Order;
import com.orderhub.order.OrderRepository;
import com.orderhub.review.ReviewDtos.AdminReviewResponse;
import com.orderhub.review.ReviewDtos.CreateReviewRequest;
import com.orderhub.review.ReviewDtos.ReviewResponse;
import com.orderhub.review.ReviewDtos.ReviewSummary;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReviewService {

    private static final Logger log = LoggerFactory.getLogger(ReviewService.class);

    private final OrderReviewRepository reviews;
    private final OrderRepository orders;
    private final Clock clock;

    public ReviewService(OrderReviewRepository reviews, OrderRepository orders, Clock clock) {
        this.reviews = reviews;
        this.orders = orders;
        this.clock = clock;
    }

    /** O dono do pedido avalia uma única vez, depois da entrega. */
    @Transactional
    public ReviewResponse create(AuthUser user, Long orderId, CreateReviewRequest request) {
        Order order = orders.findById(orderId).orElseThrow(() -> new NotFoundException("Pedido", orderId));
        if (!order.isOwnedBy(user.id())) {
            // 404 em vez de 403 para não revelar que o pedido existe.
            throw new NotFoundException("Pedido", orderId);
        }
        if (reviews.existsByOrderId(orderId)) {
            throw new BusinessException("Este pedido já foi avaliado");
        }
        OrderReview review = reviews.save(OrderReview.of(order, request.rating(), request.comment(), Instant.now(clock)));
        log.info("Pedido {} avaliado com nota {} por {}", orderId, review.getRating(), user.email());
        return ReviewResponse.from(review);
    }

    /** Avaliação do pedido, se houver. O cliente vê a do próprio pedido; o admin vê qualquer uma. */
    @Transactional(readOnly = true)
    public Optional<ReviewResponse> findByOrder(AuthUser user, Long orderId) {
        Order order = orders.findById(orderId).orElseThrow(() -> new NotFoundException("Pedido", orderId));
        if (!user.isAdmin() && !order.isOwnedBy(user.id())) {
            throw new NotFoundException("Pedido", orderId);
        }
        return reviews.findByOrderId(orderId).map(ReviewResponse::from);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminReviewResponse> listAll(Integer rating, Pageable pageable) {
        var page = rating == null ? reviews.findAll(pageable) : reviews.findByRating(rating, pageable);
        return PageResponse.of(page, AdminReviewResponse::from);
    }

    @Transactional(readOnly = true)
    public ReviewSummary summary() {
        Map<Integer, Long> byRating = new LinkedHashMap<>();
        for (int rating = OrderReview.MAX_RATING; rating >= OrderReview.MIN_RATING; rating--) {
            byRating.put(rating, 0L);
        }
        long total = 0;
        long sum = 0;
        for (var row : reviews.countByRating()) {
            byRating.put(row.getRating(), row.getCount());
            total += row.getCount();
            sum += (long) row.getRating() * row.getCount();
        }
        BigDecimal average = total == 0 ? BigDecimal.ZERO
                : BigDecimal.valueOf(sum).divide(BigDecimal.valueOf(total), 1, RoundingMode.HALF_UP);
        return new ReviewSummary(total, average, byRating);
    }
}
