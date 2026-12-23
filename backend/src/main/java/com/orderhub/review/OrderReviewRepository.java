package com.orderhub.review;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OrderReviewRepository extends JpaRepository<OrderReview, Long> {

    Optional<OrderReview> findByOrderId(Long orderId);

    boolean existsByOrderId(Long orderId);

    @Override
    @EntityGraph(attributePaths = {"customer", "order"})
    Page<OrderReview> findAll(Pageable pageable);

    @EntityGraph(attributePaths = {"customer", "order"})
    Page<OrderReview> findByRating(int rating, Pageable pageable);

    /** Quantas avaliações existem para cada nota, para o resumo do painel admin. */
    @Query("select r.rating as rating, count(r) as count from OrderReview r group by r.rating")
    List<RatingCount> countByRating();

    interface RatingCount {
        int getRating();

        long getCount();
    }
}
