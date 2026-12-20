package com.orderhub.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import com.orderhub.auth.AuthUser;
import com.orderhub.auth.Role;
import com.orderhub.auth.UserRepository;
import com.orderhub.catalog.Product;
import com.orderhub.catalog.ProductRepository;
import com.orderhub.common.BusinessException;
import com.orderhub.common.NotFoundException;
import com.orderhub.config.AppProperties;
import com.orderhub.order.OrderDtos.CreateOrderRequest;
import com.orderhub.order.OrderDtos.ItemRequest;
import com.orderhub.support.TestData;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-16T10:00:00Z");
    private static final AuthUser CUSTOMER = new AuthUser(7L, "cliente7@test.dev", Role.CUSTOMER);
    private static final AuthUser OTHER = new AuthUser(8L, "outro@test.dev", Role.CUSTOMER);
    private static final AuthUser ADMIN = new AuthUser(1L, "admin@test.dev", Role.ADMIN);

    @Mock
    private OrderRepository orders;
    @Mock
    private ProductRepository products;
    @Mock
    private UserRepository users;
    @Mock
    private ApplicationEventPublisher events;

    private OrderService service;

    @BeforeEach
    void setUp() {
        var properties = new AppProperties(null, null, null, null,
                new AppProperties.Orders(Duration.ofMinutes(30)), null, null);
        service = new OrderService(orders, products, users, properties, Clock.fixed(NOW, ZoneOffset.UTC), events);
    }

    @Test
    void deveSomarQuantidadesDoMesmoProdutoNumUnicoItem() {
        Product product = TestData.product(1, "10.00", 10);
        when(users.findById(7L)).thenReturn(Optional.of(TestData.customer(7)));
        when(products.findById(1L)).thenReturn(Optional.of(product));
        when(orders.saveAndFlush(any(Order.class))).thenAnswer(inv -> TestData.withId(inv.getArgument(0), 100L));

        var response = service.create(CUSTOMER, new CreateOrderRequest(List.of(
                new ItemRequest(1L, 2), new ItemRequest(1L, 3))));

        assertThat(response.items()).singleElement().satisfies(item -> assertThat(item.quantity()).isEqualTo(5));
        assertThat(response.total()).isEqualByComparingTo("50.00");
        assertThat(product.getStock()).isEqualTo(5);
    }

    @Test
    void deveFalharQuandoOProdutoNaoExiste() {
        when(users.findById(7L)).thenReturn(Optional.of(TestData.customer(7)));
        when(products.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(CUSTOMER, new CreateOrderRequest(List.of(new ItemRequest(99L, 1)))))
                .isInstanceOf(NotFoundException.class);
        verify(orders, never()).saveAndFlush(any());
    }

    @Test
    void naoDeveMostrarPedidoDeOutroCliente() {
        when(orders.findById(100L)).thenReturn(Optional.of(orderOf(7)));

        assertThatThrownBy(() -> service.find(OTHER, 100L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void adminVePedidoDeQualquerCliente() {
        when(orders.findById(100L)).thenReturn(Optional.of(orderOf(7)));

        assertThat(service.find(ADMIN, 100L).id()).isEqualTo(100L);
    }

    @Test
    void deveRegistrarQuemCancelou() {
        when(orders.findById(100L)).thenReturn(Optional.of(orderOf(7)));

        var response = service.cancel(CUSTOMER, 100L);

        assertThat(response.status()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(response.history().getLast().changedBy()).isEqualTo("cliente7@test.dev");
        verify(events).publishEvent(new OrderStatusChanged(100L, OrderStatus.CANCELLED));
    }

    @Test
    void adminNaoPodeMarcarPedidoComoPagoManualmente() {
        when(orders.findById(100L)).thenReturn(Optional.of(orderOf(7)));

        assertThatThrownBy(() -> service.advance(ADMIN, 100L, OrderStatus.PAID))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("SHIPPED ou DELIVERED");
    }

    @Test
    void naoExpiraPedidoDentroDoPrazo() {
        when(orders.findById(100L)).thenReturn(Optional.of(orderOf(7)));

        assertThat(service.expireIfOverdue(100L)).isFalse();
        verify(events, never()).publishEvent(any(Object.class));
    }

    private static Order orderOf(long customerId) {
        Order order = Order.place(TestData.customer(customerId), NOW.minusSeconds(60), Duration.ofMinutes(30));
        order.addItem(TestData.product(1, "10.00", 10), 1);
        return TestData.withId(order, 100L);
    }
}
