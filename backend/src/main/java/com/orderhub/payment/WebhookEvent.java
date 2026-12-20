package com.orderhub.payment;

/** Evento do gateway já validado e traduzido para o vocabulário do sistema. */
public record WebhookEvent(String eventId, Type type, String sessionId) {

    public enum Type {
        PAYMENT_SUCCEEDED,
        CHECKOUT_EXPIRED,
        IGNORED
    }
}
