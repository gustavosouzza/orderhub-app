package com.orderhub.review;

import java.time.Instant;

import com.orderhub.auth.User;
import com.orderhub.common.BusinessException;
import com.orderhub.order.Order;
import com.orderhub.order.OrderStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

/** Avaliação que o cliente deixa depois de receber o pedido. Cada pedido tem no máximo uma. */
@Entity
@Table(name = "order_reviews")
public class OrderReview {

    public static final int MIN_RATING = 1;
    public static final int MAX_RATING = 5;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User customer;

    @Column(nullable = false)
    private int rating;

    @Column(length = 500)
    private String comment;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected OrderReview() {
    }

    private OrderReview(Order order, int rating, String comment, Instant now) {
        this.order = order;
        this.customer = order.getCustomer();
        this.rating = rating;
        this.comment = comment;
        this.createdAt = now;
    }

    /** Só pedidos entregues podem ser avaliados, e a nota vai de 1 a 5. */
    public static OrderReview of(Order order, int rating, String comment, Instant now) {
        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new BusinessException("Só é possível avaliar pedidos entregues");
        }
        if (rating < MIN_RATING || rating > MAX_RATING) {
            throw new BusinessException("A nota precisa ser de 1 a 5");
        }
        String text = comment == null || comment.isBlank() ? null : comment.strip();
        return new OrderReview(order, rating, text, now);
    }

    public Long getId() {
        return id;
    }

    public Order getOrder() {
        return order;
    }

    public User getCustomer() {
        return customer;
    }

    public int getRating() {
        return rating;
    }

    public String getComment() {
        return comment;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
