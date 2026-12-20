package com.orderhub.payment;

import java.time.Instant;

/** Sessão de checkout criada no gateway: para onde mandar o cliente e até quando ela vale. */
public record CheckoutSession(String externalId, String url, Instant expiresAt) {
}
