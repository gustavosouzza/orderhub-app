package com.orderhub.order;

import java.util.Set;

/** Status do pedido e as transições permitidas a partir de cada um. */
public enum OrderStatus {
    PENDING_PAYMENT,
    PAID,
    SHIPPED,
    DELIVERED,
    CANCELLED,
    EXPIRED;

    public boolean canTransitionTo(OrderStatus target) {
        return allowedTargets().contains(target);
    }

    public boolean isFinal() {
        return allowedTargets().isEmpty();
    }

    private Set<OrderStatus> allowedTargets() {
        return switch (this) {
            case PENDING_PAYMENT -> Set.of(PAID, CANCELLED, EXPIRED);
            case PAID -> Set.of(SHIPPED);
            case SHIPPED -> Set.of(DELIVERED);
            case DELIVERED, CANCELLED, EXPIRED -> Set.of();
        };
    }
}
