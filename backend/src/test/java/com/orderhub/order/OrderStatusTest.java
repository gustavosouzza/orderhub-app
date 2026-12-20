package com.orderhub.order;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;

class OrderStatusTest {

    @ParameterizedTest(name = "{0} -> {1} = {2}")
    @CsvSource({
            "PENDING_PAYMENT, PAID, true",
            "PENDING_PAYMENT, CANCELLED, true",
            "PENDING_PAYMENT, EXPIRED, true",
            "PENDING_PAYMENT, SHIPPED, false",
            "PAID, SHIPPED, true",
            "PAID, CANCELLED, false",
            "SHIPPED, DELIVERED, true",
            "SHIPPED, PAID, false",
            "DELIVERED, SHIPPED, false"
    })
    void transicoes(OrderStatus from, OrderStatus to, boolean allowed) {
        assertThat(from.canTransitionTo(to)).isEqualTo(allowed);
    }

    @ParameterizedTest
    @EnumSource(value = OrderStatus.class, names = {"DELIVERED", "CANCELLED", "EXPIRED"})
    void statusFinaisNaoTemSaida(OrderStatus status) {
        assertThat(status.isFinal()).isTrue();
    }
}
