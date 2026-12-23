package com.orderhub.review;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;

import com.orderhub.common.BusinessException;
import com.orderhub.order.Order;
import com.orderhub.support.TestData;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class OrderReviewTest {

    private static final Instant NOW = Instant.parse("2026-12-20T12:00:00Z");

    @Test
    void avaliaPedidoEntregueELimpaComentario() {
        OrderReview review = OrderReview.of(deliveredOrder(), 5, "  Chegou quentinho!  ", NOW);

        assertThat(review.getRating()).isEqualTo(5);
        assertThat(review.getComment()).isEqualTo("Chegou quentinho!");
        assertThat(review.getCustomer().getEmail()).isEqualTo("cliente1@test.dev");
        assertThat(review.getCreatedAt()).isEqualTo(NOW);
    }

    @Test
    void comentarioEmBrancoViraNulo() {
        assertThat(OrderReview.of(deliveredOrder(), 4, "   ", NOW).getComment()).isNull();
    }

    @Test
    void naoAvaliaPedidoQueAindaNaoFoiEntregue() {
        Order order = order();
        order.markAsPaid("gateway:fake", NOW);

        assertThatThrownBy(() -> OrderReview.of(order, 5, null, NOW))
                .isInstanceOf(BusinessException.class)
                .hasMessage("Só é possível avaliar pedidos entregues");
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 6, -1})
    void notaPrecisaSerDeUmACinco(int rating) {
        assertThatThrownBy(() -> OrderReview.of(deliveredOrder(), rating, null, NOW))
                .isInstanceOf(BusinessException.class)
                .hasMessage("A nota precisa ser de 1 a 5");
    }

    private static Order order() {
        Order order = Order.place(TestData.customer(1), NOW, Duration.ofMinutes(30));
        order.addItem(TestData.product(1, "32.90", 10), 1);
        return order;
    }

    private static Order deliveredOrder() {
        Order order = order();
        order.markAsPaid("gateway:fake", NOW);
        order.ship("admin@test.dev", NOW);
        order.deliver("admin@test.dev", NOW);
        return order;
    }
}
