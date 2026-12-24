package com.orderhub.notification;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

import com.orderhub.common.NotFoundException;
import com.orderhub.config.AppProperties;
import com.orderhub.order.Order;
import com.orderhub.order.OrderItem;
import com.orderhub.order.OrderRepository;
import com.orderhub.order.OrderStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

/** Monta o e-mail de cada status do pedido a partir do template templates/email/order-status.html. */
@Component
public class OrderEmailComposer {

    private static final Locale PT_BR = Locale.of("pt", "BR");
    private static final ZoneId BRASILIA = ZoneId.of("America/Sao_Paulo");
    private static final DateTimeFormatter HOUR = DateTimeFormatter.ofPattern("HH:mm", PT_BR).withZone(BRASILIA);

    private final OrderRepository orders;
    private final TemplateEngine templates;
    private final AppProperties properties;

    public OrderEmailComposer(OrderRepository orders, TemplateEngine templates, AppProperties properties) {
        this.orders = orders;
        this.templates = templates;
        this.properties = properties;
    }

    @Transactional(readOnly = true)
    public OrderEmail compose(Long orderId, OrderStatus status) {
        Order order = orders.findById(orderId).orElseThrow(() -> new NotFoundException("Pedido", orderId));
        Content content = contentFor(order, status);
        String firstName = order.getCustomer().getName().split(" ")[0];
        String number = "#" + order.getId();
        List<Line> lines = order.getItems().stream().map(this::line).toList();

        Context ctx = new Context(PT_BR);
        ctx.setVariable("firstName", firstName);
        ctx.setVariable("number", number);
        ctx.setVariable("c", content);
        ctx.setVariable("lines", lines);
        ctx.setVariable("total", money(order.getTotal()));
        ctx.setVariable("steps", steps(status));
        ctx.setVariable("frontendUrl", properties.frontendUrl());
        String html = templates.process("email/order-status", ctx);

        StringBuilder text = new StringBuilder()
                .append("Olá, ").append(firstName).append("!\n\n")
                .append(content.headline()).append('\n').append(content.message()).append("\n\n")
                .append("Pedido ").append(number).append('\n');
        lines.forEach(l -> text.append(l.quantity()).append("x ").append(l.name()).append(" - ").append(l.subtotal()).append('\n'));
        text.append("Total: ").append(money(order.getTotal())).append("\n\n")
                .append(content.ctaLabel()).append(": ").append(content.ctaUrl()).append('\n');

        return new OrderEmail(order.getCustomer().getEmail(), content.subject(), html, text.toString());
    }

    private Content contentFor(Order order, OrderStatus status) {
        String number = "#" + order.getId();
        String orderUrl = properties.frontendUrl() + "/orders/" + order.getId();
        String menuUrl = properties.frontendUrl() + "/";
        return switch (status) {
            case PENDING_PAYMENT -> new Content(
                    "Recebemos seu pedido " + number,
                    "Pedido recebido!",
                    "Seus itens estão reservados. Conclua o pagamento até as " + HOUR.format(order.getExpiresAt())
                            + " para começarmos a preparar.",
                    "Aguardando pagamento", "#a85d08", "Pagar agora", orderUrl, false);
            case PAID -> new Content(
                    "Pagamento aprovado: pedido " + number,
                    "Pagamento aprovado!",
                    "Já estamos preparando seu pedido. Avisamos assim que ele sair para entrega.",
                    "Pagamento aprovado", "#17694a", "Acompanhar pedido", orderUrl, false);
            case SHIPPED -> new Content(
                    "Seu pedido " + number + " saiu para entrega",
                    "Saiu para entrega!",
                    "O entregador já está a caminho. Fique de olho na campainha.",
                    "A caminho", "#5b3fa8", "Acompanhar pedido", orderUrl, false);
            case DELIVERED -> new Content(
                    "Pedido " + number + " entregue",
                    "Pedido entregue. Bom apetite!",
                    "Esperamos que tenha gostado. Quando bater a fome de novo, é só pedir.",
                    "Entregue", "#17694a", "Pedir de novo", menuUrl, false);
            case CANCELLED -> new Content(
                    "Pedido " + number + " cancelado",
                    "Pedido cancelado",
                    "Seu pedido foi cancelado e nenhum valor foi cobrado.",
                    "Cancelado", "#9b1239", "Ver cardápio", menuUrl, true);
            case EXPIRED -> new Content(
                    "O prazo de pagamento do pedido " + number + " acabou",
                    "O prazo de pagamento acabou",
                    "Não recebemos o pagamento a tempo, então o pedido foi cancelado e nenhum valor foi cobrado.",
                    "Expirado", "#9b1239", "Fazer novo pedido", menuUrl, true);
        };
    }

    /** Linha do tempo igual à da tela do pedido: Recebido, Pago, A caminho, Entregue. */
    private static List<Step> steps(OrderStatus status) {
        int current = switch (status) {
            case PENDING_PAYMENT -> 0;
            case PAID -> 1;
            case SHIPPED -> 2;
            case DELIVERED -> 3;
            case CANCELLED, EXPIRED -> -1;
        };
        List<String> labels = List.of("Recebido", "Pago", "A caminho", "Entregue");
        return java.util.stream.IntStream.range(0, labels.size())
                .mapToObj(i -> new Step(labels.get(i), i <= current, i == current))
                .toList();
    }

    private Line line(OrderItem item) {
        String image = item.getProduct().getImageUrl();
        if (image != null && image.startsWith("/")) {
            image = properties.frontendUrl() + image;
        }
        return new Line(item.getProductName(), item.getQuantity(), money(item.subtotal()), image);
    }

    private static String money(BigDecimal value) {
        return NumberFormat.getCurrencyInstance(PT_BR).format(value).replace('\u00a0', ' ');
    }

    public record Content(String subject, String headline, String message, String badge, String accent,
                          String ctaLabel, String ctaUrl, boolean closed) {
    }

    public record Line(String name, int quantity, String subtotal, String imageUrl) {
    }

    public record Step(String label, boolean done, boolean current) {
    }
}
