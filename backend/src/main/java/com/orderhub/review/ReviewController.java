package com.orderhub.review;

import com.orderhub.auth.AuthUser;
import com.orderhub.review.ReviewDtos.CreateReviewRequest;
import com.orderhub.review.ReviewDtos.ReviewResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/orders/{orderId}/review")
@Tag(name = "Avaliações")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Avalia um pedido entregue com nota de 1 a 5 e comentário opcional")
    public ReviewResponse create(@AuthenticationPrincipal AuthUser user, @PathVariable Long orderId,
                                 @RequestBody @Valid CreateReviewRequest request) {
        return reviewService.create(user, orderId, request);
    }

    @GetMapping
    @Operation(summary = "Avaliação do pedido. Devolve 204 se ainda não foi avaliado")
    public ResponseEntity<ReviewResponse> get(@AuthenticationPrincipal AuthUser user, @PathVariable Long orderId) {
        return reviewService.findByOrder(user, orderId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }
}
