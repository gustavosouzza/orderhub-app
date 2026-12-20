package com.orderhub.payment;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.orderhub.common.InvalidWebhookException;
import com.orderhub.config.AppProperties;
import com.orderhub.order.Order;
import com.orderhub.order.OrderItem;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.net.Webhook;
import com.stripe.param.checkout.SessionCreateParams;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Checkout hospedado do Stripe. Use as chaves de teste (sk_test_...) e os cartões de teste do Stripe. */
@Component
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "stripe")
public class StripePaymentGateway implements PaymentGateway {

    /** O Stripe exige que a sessão dure pelo menos 30 minutos. */
    private static final Duration SESSION_TTL = Duration.ofMinutes(31);

    private final AppProperties.Payment.Stripe config;
    private final String frontendUrl;
    private final RequestOptions requestOptions;

    public StripePaymentGateway(AppProperties properties) {
        this.config = properties.payment().stripe();
        this.frontendUrl = properties.frontendUrl();
        if (config.secretKey() == null || config.secretKey().isBlank()
                || config.webhookSecret() == null || config.webhookSecret().isBlank()) {
            throw new IllegalStateException(
                    "PAYMENT_PROVIDER=stripe exige STRIPE_SECRET_KEY e STRIPE_WEBHOOK_SECRET configurados");
        }
        this.requestOptions = RequestOptions.builder().setApiKey(config.secretKey()).build();
    }

    @Override
    public String name() {
        return "stripe";
    }

    @Override
    public CheckoutSession createCheckout(Order order) {
        Instant expiresAt = Instant.now().plus(SESSION_TTL);
        SessionCreateParams.Builder params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setClientReferenceId(order.getId().toString())
                .putMetadata("orderId", order.getId().toString())
                .setCustomerEmail(order.getCustomer().getEmail())
                .setSuccessUrl(frontendUrl + "/checkout/success?order=" + order.getId())
                .setCancelUrl(frontendUrl + "/checkout/cancel?order=" + order.getId())
                .setExpiresAt(expiresAt.getEpochSecond());

        for (OrderItem item : order.getItems()) {
            params.addLineItem(SessionCreateParams.LineItem.builder()
                    .setQuantity((long) item.getQuantity())
                    .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                            .setCurrency(config.currency())
                            .setUnitAmount(toCents(item.getUnitPrice()))
                            .setProductData(SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                    .setName(item.getProductName())
                                    .build())
                            .build())
                    .build());
        }

        try {
            Session session = Session.create(params.build(), requestOptions);
            return new CheckoutSession(session.getId(), session.getUrl(), expiresAt);
        } catch (StripeException ex) {
            throw new PaymentGatewayException("Falha ao criar o checkout no Stripe: " + ex.getMessage(), ex);
        }
    }

    @Override
    public WebhookEvent parseWebhook(String payload, String signatureHeader) {
        if (signatureHeader == null) {
            throw new InvalidWebhookException("Cabeçalho Stripe-Signature ausente");
        }
        try {
            // Só valida a assinatura aqui; os campos são lidos do JSON bruto para não depender da versão da API.
            Webhook.Signature.verifyHeader(payload, signatureHeader, config.webhookSecret(), Webhook.DEFAULT_TOLERANCE);
        } catch (SignatureVerificationException ex) {
            throw new InvalidWebhookException("Assinatura do Stripe inválida");
        }

        JsonObject event = JsonParser.parseString(payload).getAsJsonObject();
        String eventId = event.get("id").getAsString();
        String type = event.get("type").getAsString();
        JsonObject session = event.getAsJsonObject("data").getAsJsonObject("object");
        String sessionId = session.get("id").getAsString();

        return switch (type) {
            case "checkout.session.completed" -> {
                boolean paid = "paid".equals(session.get("payment_status").getAsString());
                yield new WebhookEvent(eventId, paid ? WebhookEvent.Type.PAYMENT_SUCCEEDED : WebhookEvent.Type.IGNORED,
                        sessionId);
            }
            case "checkout.session.async_payment_succeeded" ->
                    new WebhookEvent(eventId, WebhookEvent.Type.PAYMENT_SUCCEEDED, sessionId);
            case "checkout.session.expired" -> new WebhookEvent(eventId, WebhookEvent.Type.CHECKOUT_EXPIRED, sessionId);
            default -> new WebhookEvent(eventId, WebhookEvent.Type.IGNORED, sessionId);
        };
    }

    static long toCents(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP).movePointRight(2).longValueExact();
    }
}
