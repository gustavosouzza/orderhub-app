package com.orderhub.payment;

import java.time.Instant;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    public record CheckoutResponse(Long orderId, String provider, String checkoutUrl, Instant expiresAt) {
    }
}
