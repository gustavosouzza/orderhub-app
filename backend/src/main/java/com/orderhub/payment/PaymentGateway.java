package com.orderhub.payment;

import com.orderhub.order.Order;

/**
 * Porta para o provedor de pagamento. Trocar Stripe por Mercado Pago é escrever outra implementação
 * desta interface, sem mexer em pedidos nem no restante do sistema.
 */
public interface PaymentGateway {

    String name();

    CheckoutSession createCheckout(Order order);

    /**
     * Valida a assinatura e traduz o evento.
     *
     * @throws com.orderhub.common.InvalidWebhookException se a assinatura não confere
     */
    WebhookEvent parseWebhook(String payload, String signatureHeader);
}
