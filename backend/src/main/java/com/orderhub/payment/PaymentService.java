package com.orderhub.payment;

import java.time.Clock;
import java.time.Instant;

import com.orderhub.auth.AuthUser;
import com.orderhub.common.BusinessException;
import com.orderhub.common.NotFoundException;
import com.orderhub.order.Order;
import com.orderhub.order.OrderRepository;
import com.orderhub.order.OrderStatus;
import com.orderhub.order.OrderStatusChanged;
import com.orderhub.payment.PaymentDtos.CheckoutResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentGateway gateway;
    private final PaymentRepository payments;
    private final OrderRepository orders;
    private final ProcessedWebhookEventRepository processedEvents;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public PaymentService(PaymentGateway gateway, PaymentRepository payments, OrderRepository orders,
                          ProcessedWebhookEventRepository processedEvents, Clock clock,
                          ApplicationEventPublisher events) {
        this.gateway = gateway;
        this.payments = payments;
        this.orders = orders;
        this.processedEvents = processedEvents;
        this.clock = clock;
        this.events = events;
    }

    /** Abre (ou reaproveita) a sessão de checkout do pedido no gateway. */
    @Transactional
    public CheckoutResponse startCheckout(AuthUser user, Long orderId) {
        Order order = orders.findById(orderId)
                .filter(o -> o.isOwnedBy(user.id()))
                .orElseThrow(() -> new NotFoundException("Pedido", orderId));
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new BusinessException("Este pedido não está aguardando pagamento");
        }

        Instant now = Instant.now(clock);
        Payment payment = payments.findByOrderId(orderId).orElse(null);
        if (payment != null && payment.getStatus() == PaymentStatus.PENDING) {
            return new CheckoutResponse(orderId, payment.getProvider(), payment.getCheckoutUrl(), order.getExpiresAt());
        }

        CheckoutSession session = gateway.createCheckout(order);
        if (payment == null) {
            payments.save(new Payment(order, gateway.name(), session, now));
        } else {
            payment.restart(session, now);
        }
        order.extendPaymentDeadline(session.expiresAt());
        log.info("Checkout {} aberto para o pedido {} via {}", session.externalId(), orderId, gateway.name());
        return new CheckoutResponse(orderId, gateway.name(), session.url(), order.getExpiresAt());
    }

    /**
     * Trata o webhook do gateway. É idempotente: o mesmo evento recebido duas vezes só tem efeito uma vez.
     */
    @Transactional
    public void handleWebhook(String payload, String signature) {
        WebhookEvent event = gateway.parseWebhook(payload, signature);
        if (processedEvents.existsById(event.eventId())) {
            log.info("Evento {} já processado, ignorando", event.eventId());
            return;
        }
        processedEvents.save(new ProcessedWebhookEvent(event.eventId(), Instant.now(clock)));

        if (event.type() == WebhookEvent.Type.IGNORED) {
            return;
        }
        Payment payment = payments.findByExternalId(event.sessionId()).orElse(null);
        if (payment == null) {
            log.warn("Webhook {} para sessão desconhecida {}", event.eventId(), event.sessionId());
            return;
        }

        switch (event.type()) {
            case PAYMENT_SUCCEEDED -> confirm(payment);
            case CHECKOUT_EXPIRED -> payment.markExpired();
            default -> { }
        }
    }

    private void confirm(Payment payment) {
        Instant now = Instant.now(clock);
        payment.markPaid(now);
        Order order = payment.getOrder();
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
            order.markAsPaid("gateway:" + payment.getProvider(), now);
            log.info("Pedido {} pago via {}", order.getId(), payment.getProvider());
            events.publishEvent(new OrderStatusChanged(order.getId(), OrderStatus.PAID));
        } else {
            // Pagamento chegou depois de o pedido ser cancelado ou expirar: precisa de estorno manual.
            log.warn("Pagamento {} confirmado para o pedido {} em status {}: requer estorno",
                    payment.getExternalId(), order.getId(), order.getStatus());
        }
    }
}
