package com.orderhub.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import com.orderhub.common.InvalidWebhookException;
import com.orderhub.config.AppProperties;
import org.junit.jupiter.api.Test;

class StripePaymentGatewayTest {

    private static final String SECRET = "whsec_test_secret";

    private final StripePaymentGateway gateway = new StripePaymentGateway(new AppProperties(null, null,
            "http://localhost:5173", null, null,
            new AppProperties.Payment("stripe", new AppProperties.Payment.Stripe("sk_test_x", SECRET, "brl"), null),
            null));

    @Test
    void checkoutConcluidoEPagoViraPagamentoAprovado() throws Exception {
        String payload = event("evt_1", "checkout.session.completed", "cs_test_1", "paid");

        WebhookEvent event = gateway.parseWebhook(payload, signature(payload, SECRET));

        assertThat(event).isEqualTo(new WebhookEvent("evt_1", WebhookEvent.Type.PAYMENT_SUCCEEDED, "cs_test_1"));
    }

    @Test
    void checkoutConcluidoSemPagamentoAindaNaoConfirmaOPedido() throws Exception {
        String payload = event("evt_2", "checkout.session.completed", "cs_test_1", "unpaid");

        assertThat(gateway.parseWebhook(payload, signature(payload, SECRET)).type())
                .isEqualTo(WebhookEvent.Type.IGNORED);
    }

    @Test
    void sessaoExpirada() throws Exception {
        String payload = event("evt_3", "checkout.session.expired", "cs_test_1", "unpaid");

        assertThat(gateway.parseWebhook(payload, signature(payload, SECRET)).type())
                .isEqualTo(WebhookEvent.Type.CHECKOUT_EXPIRED);
    }

    @Test
    void recusaAssinaturaComOutroSegredo() throws Exception {
        String payload = event("evt_4", "checkout.session.completed", "cs_test_1", "paid");

        assertThatThrownBy(() -> gateway.parseWebhook(payload, signature(payload, "whsec_outro")))
                .isInstanceOf(InvalidWebhookException.class);
    }

    @Test
    void recusaPayloadAlterado() throws Exception {
        String payload = event("evt_5", "checkout.session.completed", "cs_test_1", "paid");
        String header = signature(payload, SECRET);

        assertThatThrownBy(() -> gateway.parseWebhook(payload.replace("cs_test_1", "cs_test_2"), header))
                .isInstanceOf(InvalidWebhookException.class);
    }

    @Test
    void converteReaisParaCentavos() {
        assertThat(StripePaymentGateway.toCents(new BigDecimal("349.90"))).isEqualTo(34990L);
        assertThat(StripePaymentGateway.toCents(new BigDecimal("0.01"))).isEqualTo(1L);
    }

    private static String event(String id, String type, String sessionId, String paymentStatus) {
        return """
                {"id":"%s","object":"event","type":"%s","data":{"object":{"id":"%s","object":"checkout.session","payment_status":"%s"}}}"""
                .formatted(id, type, sessionId, paymentStatus);
    }

    /** Mesmo formato do cabeçalho Stripe-Signature: t=timestamp,v1=HMAC-SHA256(timestamp.payload). */
    private static String signature(String payload, String secret) throws Exception {
        long timestamp = Instant.now().getEpochSecond();
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String hash = HexFormat.of().formatHex(mac.doFinal((timestamp + "." + payload).getBytes(StandardCharsets.UTF_8)));
        return "t=" + timestamp + ",v1=" + hash;
    }
}
