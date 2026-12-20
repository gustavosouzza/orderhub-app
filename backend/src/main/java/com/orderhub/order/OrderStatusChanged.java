package com.orderhub.order;

/**
 * Evento publicado sempre que um pedido é criado ou muda de status.
 * Quem escuta (como os e-mails) só recebe depois do commit, então nunca vê uma mudança desfeita.
 */
public record OrderStatusChanged(Long orderId, OrderStatus status) {
}
