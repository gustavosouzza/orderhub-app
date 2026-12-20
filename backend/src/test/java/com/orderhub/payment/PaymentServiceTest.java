package com.orderhub.payment;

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
import java.util.Optional;

import com.orderhub.auth.AuthUser;
import com.orderhub.auth.Role;
import com.orderhub.common.BusinessException;
import com.orderhub.common.InvalidWebhookException;
import com.orderhub.order.Order;
import com.orderhub.order.OrderRepository;
import com.orderhub.order.OrderStatus;
import com.orderhub.order.OrderStatusChanged;
import com.orderhub.support.TestData;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-16T10:00:00Z");
    private static final AuthUser CUSTOMER = new AuthUser(7L, "cliente7@test.dev", Role.CUSTOMER);

    @Mock
    private ApplicationEventPublisher events;
    @Mock
    private PaymentGateway gateway;
    @Mock
    private PaymentRepository payments;
    @Mock
    private OrderRepository orders;
    @Mock
    private ProcessedWebhookEventRepository processedEvents;

    private PaymentService service;
    private Order order;

    @BeforeEach
    void setUp() {
        service = new PaymentService(gateway, payments, orders, processedEvents, Clock.fixed(NOW, ZoneOffset.UTC), events);
        order = Order.place(TestData.customer(7), NOW, Duration.ofMinutes(30));
        order.addItem(TestData.product(1, "100.00", 5), 2);
        TestData.withId(order, 100L);
    }

    @Test
    void deveAbrirCheckoutEEstenderOPrazoDoPedido() {
        Instant sessionExpiry = NOW.plus(Duration.ofMinutes(45));
        when(orders.findById(100L)).thenReturn(Optional.of(order));
        when(payments.findByOrderId(100L)).thenReturn(Optional.empty());
        when(gateway.name()).thenReturn("stripe");
        when(gateway.createCheckout(order)).thenReturn(new CheckoutSession("cs_test_1", "https://pay/cs_test_1", sessionExpiry));

        var response = service.startCheckout(CUSTOMER, 100L);

        assertThat(response.checkoutUrl()).isEqualTo("https://pay/cs_test_1");
        assertThat(order.getExpiresAt()).isEqualTo(sessionExpiry);
        verify(payments).save(any(Payment.class));
    }

    @Test
    void deveReaproveitarCheckoutPendente() {
        Payment existing = new Payment(order, "stripe", new CheckoutSession("cs_1", "https://pay/cs_1", NOW), NOW);
        when(orders.findById(100L)).thenReturn(Optional.of(order));
        when(payments.findByOrderId(100L)).thenReturn(Optional.of(existing));

        var response = service.startCheckout(CUSTOMER, 100L);

        assertThat(response.checkoutUrl()).isEqualTo("https://pay/cs_1");
        verify(gateway, never()).createCheckout(any());
    }

    @Test
    void naoAbreCheckoutDePedidoCancelado() {
        order.cancel("cliente7@test.dev", NOW);
        when(orders.findById(100L)).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> service.startCheckout(CUSTOMER, 100L)).isInstanceOf(BusinessException.class);
    }

    @Test
    void webhookAprovadoMarcaOPedidoComoPago() {
        Payment payment = new Payment(order, "stripe", new CheckoutSession("cs_1", "u", NOW), NOW);
        when(gateway.parseWebhook("{}", "sig"))
                .thenReturn(new WebhookEvent("evt_1", WebhookEvent.Type.PAYMENT_SUCCEEDED, "cs_1"));
        when(processedEvents.existsById("evt_1")).thenReturn(false);
        when(payments.findByExternalId("cs_1")).thenReturn(Optional.of(payment));

        service.handleWebhook("{}", "sig");

        assertThat(order.getStatus()).isEqualTo(OrderStatus.PAID);
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PAID);
        assertThat(payment.getPaidAt()).isEqualTo(NOW);
        verify(processedEvents).save(any(ProcessedWebhookEvent.class));
        verify(events).publishEvent(new OrderStatusChanged(order.getId(), OrderStatus.PAID));
    }

    @Test
    void webhookRepetidoNaoTemEfeito() {
        when(gateway.parseWebhook("{}", "sig"))
                .thenReturn(new WebhookEvent("evt_1", WebhookEvent.Type.PAYMENT_SUCCEEDED, "cs_1"));
        when(processedEvents.existsById("evt_1")).thenReturn(true);

        service.handleWebhook("{}", "sig");

        verify(payments, never()).findByExternalId(any());
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT);
    }

    @Test
    void pagamentoDePedidoJaCanceladoNaoReabreOPedido() {
        Payment payment = new Payment(order, "stripe", new CheckoutSession("cs_1", "u", NOW), NOW);
        order.cancel("cliente7@test.dev", NOW);
        when(gateway.parseWebhook("{}", "sig"))
                .thenReturn(new WebhookEvent("evt_2", WebhookEvent.Type.PAYMENT_SUCCEEDED, "cs_1"));
        when(payments.findByExternalId("cs_1")).thenReturn(Optional.of(payment));

        service.handleWebhook("{}", "sig");

        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PAID);
        verify(events, never()).publishEvent(any(Object.class));
    }

    @Test
    void assinaturaInvalidaEhRecusada() {
        when(gateway.parseWebhook("{}", "bad")).thenThrow(new InvalidWebhookException("Assinatura inválida"));

        assertThatThrownBy(() -> service.handleWebhook("{}", "bad")).isInstanceOf(InvalidWebhookException.class);
        verify(processedEvents, never()).save(any());
    }
}
