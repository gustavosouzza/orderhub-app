package com.orderhub.payment;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.orderhub.common.InvalidWebhookException;
import com.orderhub.config.AppProperties;
import com.orderhub.order.Order;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Gateway simulado para rodar o projeto sem conta no Stripe. Ele imita o fluxo real: checkout em outra
 * página e confirmação por webhook assinado com HMAC-SHA256, passando pelo mesmo código do Stripe.
 */
@Component
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "fake", matchIfMissing = true)
public class FakePaymentGateway implements PaymentGateway {

    public static final String SIGNATURE_HEADER = "X-Fake-Signature";
    private static final Duration SESSION_TTL = Duration.ofMinutes(31);

    private final byte[] secret;
    private final String publicApiUrl;

    public FakePaymentGateway(AppProperties properties) {
        this.secret = properties.payment().fake().webhookSecret().getBytes(StandardCharsets.UTF_8);
        this.publicApiUrl = properties.publicApiUrl();
    }

    @Override
    public String name() {
        return "fake";
    }

    @Override
    public CheckoutSession createCheckout(Order order) {
        String sessionId = "fake_cs_" + UUID.randomUUID().toString().replace("-", "");
        return new CheckoutSession(sessionId, publicApiUrl + "/api/v1/payments/fake/checkout/" + sessionId,
                Instant.now().plus(SESSION_TTL));
    }

    @Override
    public WebhookEvent parseWebhook(String payload, String signatureHeader) {
        if (signatureHeader == null || !MessageDigest.isEqual(
                sign(payload).getBytes(StandardCharsets.UTF_8), signatureHeader.getBytes(StandardCharsets.UTF_8))) {
            throw new InvalidWebhookException("Assinatura do webhook inválida");
        }
        JsonObject event = JsonParser.parseString(payload).getAsJsonObject();
        WebhookEvent.Type type = switch (event.get("type").getAsString()) {
            case "payment.succeeded" -> WebhookEvent.Type.PAYMENT_SUCCEEDED;
            case "checkout.expired" -> WebhookEvent.Type.CHECKOUT_EXPIRED;
            default -> WebhookEvent.Type.IGNORED;
        };
        return new WebhookEvent(event.get("id").getAsString(), type, event.get("sessionId").getAsString());
    }

    /** Monta um evento assinado, como o gateway real faria. */
    public SignedPayload buildEvent(String type, String sessionId) {
        JsonObject event = new JsonObject();
        event.addProperty("id", "evt_fake_" + UUID.randomUUID().toString().replace("-", ""));
        event.addProperty("type", type);
        event.addProperty("sessionId", sessionId);
        String payload = event.toString();
        return new SignedPayload(payload, sign(payload));
    }

    public String sign(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException(ex);
        }
    }

    public record SignedPayload(String payload, String signature) {
    }
}
