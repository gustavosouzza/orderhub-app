package com.orderhub.review;

import com.orderhub.common.PageResponse;
import com.orderhub.review.ReviewDtos.AdminReviewResponse;
import com.orderhub.review.ReviewDtos.ReviewSummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/reviews")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin: avaliações")
public class AdminReviewController {

    private final ReviewService reviewService;

    public AdminReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping
    @Operation(summary = "Avaliações dos clientes, das mais recentes para as mais antigas, com filtro opcional por nota")
    public PageResponse<AdminReviewResponse> list(
            @RequestParam(required = false) Integer rating,
            @ParameterObject @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return reviewService.listAll(rating, pageable);
    }

    @GetMapping("/summary")
    @Operation(summary = "Nota média e quantidade de avaliações por nota")
    public ReviewSummary summary() {
        return reviewService.summary();
    }
}
