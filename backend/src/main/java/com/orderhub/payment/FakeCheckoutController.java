package com.orderhub.payment;

import java.net.URI;
import java.text.NumberFormat;
import java.util.Locale;

import com.orderhub.common.NotFoundException;
import com.orderhub.config.AppProperties;
import com.orderhub.order.Order;
import com.orderhub.order.OrderItem;
import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;

/**
 * Página de checkout simulada, ativa só com PAYMENT_PROVIDER=fake. O botão "Pagar" dispara um webhook
 * assinado que passa pelo mesmo PaymentService usado com o Stripe.
 */
@Hidden
@RestController
@RequestMapping("/api/v1/payments/fake/checkout")
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "fake", matchIfMissing = true)
public class FakeCheckoutController {

    private final PaymentRepository payments;
    private final PaymentService paymentService;
    private final FakePaymentGateway gateway;
    private final String frontendUrl;

    public FakeCheckoutController(PaymentRepository payments, PaymentService paymentService,
                                  FakePaymentGateway gateway, AppProperties properties) {
        this.payments = payments;
        this.paymentService = paymentService;
        this.gateway = gateway;
        this.frontendUrl = properties.frontendUrl();
    }

    @GetMapping(value = "/{sessionId}", produces = MediaType.TEXT_HTML_VALUE)
    @Transactional(readOnly = true)
    public String page(@PathVariable String sessionId) {
        Payment payment = payments.findByExternalId(sessionId)
                .orElseThrow(() -> new NotFoundException("Sessão de checkout", sessionId));
        Order order = payment.getOrder();
        NumberFormat brl = NumberFormat.getCurrencyInstance(Locale.of("pt", "BR"));

        StringBuilder rows = new StringBuilder();
        for (OrderItem item : order.getItems()) {
            rows.append("<tr><td>").append(HtmlUtils.htmlEscape(item.getProductName()))
                    .append(" <span class=q>× ").append(item.getQuantity()).append("</span></td><td>")
                    .append(brl.format(item.subtotal())).append("</td></tr>");
        }
        String safeId = HtmlUtils.htmlEscape(sessionId);
        return """
                <!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
                <meta name="viewport" content="width=device-width,initial-scale=1">
                <title>Checkout simulado</title>
                <style>
                body{font-family:system-ui,sans-serif;background:#fff8ec;margin:0;display:grid;place-items:center;min-height:100vh;color:#2b1a12}
                .card{background:#fff;border-radius:24px;border:1px solid #ecdfc8;box-shadow:0 10px 30px #4a2c141f;padding:32px;width:min(420px,92vw)}
                .tag{display:inline-block;background:#fff0c7;color:#84480a;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}
                h1{font-size:20px;margin:12px 0 4px}p{color:#6b5548;margin:0 0 20px;font-size:14px}
                table{width:100%%;border-collapse:collapse;font-size:14px}td{padding:8px 0;border-bottom:1px solid #ecdfc8}
                td:last-child{text-align:right}.q{color:#6b5548}.total td{font-weight:700;border:0;padding-top:16px}
                button{font:inherit;width:100%%;border:0;border-radius:14px;padding:14px;font-size:15px;font-weight:600;cursor:pointer;margin-top:12px}
                .pay{background:#d6321f;color:#fff}.cancel{background:#f8eedd;color:#2b1a12}
                </style></head><body><div class="card">
                <span class="tag">Modo de demonstração</span>
                <h1>Pedido #%d</h1>
                <p>Pagamento simulado: nenhum valor é cobrado. Com o Stripe configurado, esta etapa é o checkout do Stripe.</p>
                <table>%s<tr class="total"><td>Total</td><td>%s</td></tr></table>
                <form method="post" action="%s/pay"><button class="pay">Pagar %s</button></form>
                <form method="post" action="%s/cancel"><button class="cancel">Voltar à loja</button></form>
                </div></body></html>
                """.formatted(order.getId(), rows, brl.format(order.getTotal()), safeId, brl.format(order.getTotal()),
                safeId);
    }

    @PostMapping("/{sessionId}/pay")
    public ResponseEntity<Void> pay(@PathVariable String sessionId) {
        Payment payment = payments.findByExternalId(sessionId)
                .orElseThrow(() -> new NotFoundException("Sessão de checkout", sessionId));
        var event = gateway.buildEvent("payment.succeeded", sessionId);
        paymentService.handleWebhook(event.payload(), event.signature());
        return redirect(frontendUrl + "/checkout/success?order=" + payment.getOrder().getId());
    }

    @PostMapping("/{sessionId}/cancel")
    public ResponseEntity<Void> cancel(@PathVariable String sessionId) {
        Payment payment = payments.findByExternalId(sessionId)
                .orElseThrow(() -> new NotFoundException("Sessão de checkout", sessionId));
        return redirect(frontendUrl + "/checkout/cancel?order=" + payment.getOrder().getId());
    }

    private static ResponseEntity<Void> redirect(String url) {
        return ResponseEntity.status(HttpStatus.SEE_OTHER).header(HttpHeaders.LOCATION, URI.create(url).toString()).build();
    }
}
