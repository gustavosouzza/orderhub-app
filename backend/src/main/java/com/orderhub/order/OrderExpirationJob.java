package com.orderhub.order;

import java.time.Clock;
import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Expira pedidos que passaram do prazo de pagamento e devolve o estoque reservado. */
@Component
public class OrderExpirationJob {

    private static final Logger log = LoggerFactory.getLogger(OrderExpirationJob.class);

    private final OrderRepository orders;
    private final OrderService orderService;
    private final Clock clock;

    public OrderExpirationJob(OrderRepository orders, OrderService orderService, Clock clock) {
        this.orders = orders;
        this.orderService = orderService;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${app.orders.expiration-check-interval:60000}", initialDelay = 30000)
    public int expireOverdueOrders() {
        int expired = 0;
        for (Long id : orders.findOverdueIds(Instant.now(clock))) {
            try {
                if (orderService.expireIfOverdue(id)) {
                    expired++;
                }
            } catch (RuntimeException ex) {
                // Um pedido com problema não pode travar os outros; ele é tentado de novo na próxima rodada.
                log.warn("Não foi possível expirar o pedido {}: {}", id, ex.getMessage());
            }
        }
        return expired;
    }
}
