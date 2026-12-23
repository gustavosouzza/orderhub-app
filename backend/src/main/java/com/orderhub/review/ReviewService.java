package com.orderhub.review;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;

import com.orderhub.auth.AuthUser;
import com.orderhub.common.BusinessException;
import com.orderhub.common.NotFoundException;
import com.orderhub.order.Order;
import com.orderhub.order.OrderRepository;
import com.orderhub.review.ReviewDtos.CreateReviewRequest;
import com.orderhub.review.ReviewDtos.ReviewResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
}
