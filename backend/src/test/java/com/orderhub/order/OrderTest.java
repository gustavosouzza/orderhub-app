package com.orderhub.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;

import com.orderhub.catalog.Product;
import com.orderhub.common.BusinessException;
import com.orderhub.support.TestData;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class OrderTest {

    private static final Instant NOW = Instant.parse("2026-12-16T10:00:00Z");

    private Product burger;
    private Product fries;
    private Order order;

    @BeforeEach
    void setUp() {
        burger = TestData.product(1, "349.90", 10);
        fries = TestData.product(2, "99.95", 5);
        order = Order.place(TestData.customer(7), NOW, Duration.ofMinutes(30));
    }

    @Test
    @DisplayName("um pedido novo começa aguardando pagamento, com o histórico inicial")
    void newOrderStartsPending() {
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT);
        assertThat(order.getExpiresAt()).isEqualTo(NOW.plus(Duration.ofMinutes(30)));
        assertThat(order.getHistory()).singleElement()
                .satisfies(h -> assertThat(h.getToStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT));
    }

    @Test
    void deveCalcularTotalComPrecoDeCadaItem() {
        order.addItem(burger, 2);
        order.addItem(fries, 3);

        assertThat(order.getTotal()).isEqualByComparingTo(new BigDecimal("999.65"));
    }

    @Test
    void deveReservarEstoqueAoAdicionarItem() {
        order.addItem(burger, 4);

        assertThat(burger.getStock()).isEqualTo(6);
    }

    @Test
    void deveCopiarOPrecoParaOItem() {
        order.addItem(burger, 1);
        burger.update("X-Burger novo", null, new BigDecimal("999.00"), 9, null, burger.getCategory());

        assertThat(order.getItems().getFirst().getUnitPrice()).isEqualByComparingTo("349.90");
        assertThat(order.getItems().getFirst().getProductName()).isEqualTo("Produto 1");
    }

    @Test
    void deveRecusarItemSemEstoqueSuficiente() {
        assertThatThrownBy(() -> order.addItem(fries, 6))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Estoque insuficiente");
        assertThat(fries.getStock()).isEqualTo(5);
    }

    @Test
    void deveSeguirOFluxoCompletoAteEntregue() {
        order.addItem(burger, 1);

        order.markAsPaid("gateway:stripe", NOW.plusSeconds(60));
        order.ship("admin@test.dev", NOW.plusSeconds(120));
        order.deliver("admin@test.dev", NOW.plusSeconds(180));

        assertThat(order.getStatus()).isEqualTo(OrderStatus.DELIVERED);
        assertThat(order.getHistory()).extracting(OrderStatusHistory::getToStatus).containsExactly(
                OrderStatus.PENDING_PAYMENT, OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED);
        assertThat(order.getHistory().get(1).getChangedBy()).isEqualTo("gateway:stripe");
    }

    @Test
    void deveDevolverEstoqueAoCancelar() {
        order.addItem(burger, 3);

        order.cancel("cliente7@test.dev", NOW);

        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(burger.getStock()).isEqualTo(10);
    }

    @Test
    void deveDevolverEstoqueAoExpirar() {
        order.addItem(fries, 5);

        order.expire(NOW.plus(Duration.ofHours(1)));

        assertThat(order.getStatus()).isEqualTo(OrderStatus.EXPIRED);
        assertThat(fries.getStock()).isEqualTo(5);
    }

    @Test
    void deveRecusarCancelamentoDePedidoJaPago() {
        order.addItem(burger, 1);
        order.markAsPaid("gateway:stripe", NOW);

        assertThatThrownBy(() -> order.cancel("cliente7@test.dev", NOW))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("PAID para CANCELLED");
        assertThat(burger.getStock()).isEqualTo(9);
    }

    @Test
    void deveRecusarEnvioDePedidoNaoPago() {
        assertThatThrownBy(() -> order.ship("admin@test.dev", NOW)).isInstanceOf(BusinessException.class);
    }

    @Test
    void deveSaberQuandoOPrazoDePagamentoVenceu() {
        assertThat(order.isPaymentOverdue(NOW.plus(Duration.ofMinutes(29)))).isFalse();
        assertThat(order.isPaymentOverdue(NOW.plus(Duration.ofMinutes(31)))).isTrue();
    }

    @Test
    void deveEstenderOPrazoQuandoOCheckoutDuraMais() {
        Instant later = NOW.plus(Duration.ofMinutes(45));

        order.extendPaymentDeadline(later);
        order.extendPaymentDeadline(NOW);

        assertThat(order.getExpiresAt()).isEqualTo(later);
    }
}
