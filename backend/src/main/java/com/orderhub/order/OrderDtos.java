package com.orderhub.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class OrderDtos {

    private OrderDtos() {
    }

    public record CreateOrderRequest(@NotEmpty @Size(max = 50) List<@Valid ItemRequest> items) {
    }

    public record ItemRequest(@NotNull Long productId, @NotNull @Min(1) @Max(99) Integer quantity) {
    }

    public record UpdateStatusRequest(@NotNull OrderStatus status) {
    }

    /** Resumo do painel admin. Faturamento considera só pedidos pagos (pagos, em entrega ou entregues). */
    public record DashboardSummary(long totalOrders, java.util.Map<OrderStatus, Long> ordersByStatus,
                                   BigDecimal revenue, BigDecimal averageTicket, long awaitingDispatch) {
    }

    public record CustomerSummary(Long id, String name, String email) {
    }

    public record ItemResponse(Long productId, String productName, BigDecimal unitPrice, int quantity,
                               BigDecimal subtotal, String imageUrl) {

        static ItemResponse from(OrderItem item) {
            return new ItemResponse(item.getProduct().getId(), item.getProductName(), item.getUnitPrice(),
                    item.getQuantity(), item.subtotal(), item.getProduct().getImageUrl());
        }
    }

    public record HistoryResponse(OrderStatus from, OrderStatus to, String changedBy, Instant changedAt) {

        static HistoryResponse from(OrderStatusHistory history) {
            return new HistoryResponse(history.getFromStatus(), history.getToStatus(), history.getChangedBy(),
                    history.getChangedAt());
        }
    }

    public record OrderSummary(Long id, OrderStatus status, BigDecimal total, int itemCount, Instant createdAt,
                               CustomerSummary customer) {

        public static OrderSummary from(Order order) {
            int count = order.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
            var customer = order.getCustomer();
            return new OrderSummary(order.getId(), order.getStatus(), order.getTotal(), count, order.getCreatedAt(),
                    new CustomerSummary(customer.getId(), customer.getName(), customer.getEmail()));
        }
    }

    public record OrderResponse(Long id, OrderStatus status, BigDecimal total, Instant createdAt, Instant updatedAt,
                                Instant expiresAt, CustomerSummary customer, List<ItemResponse> items,
                                List<HistoryResponse> history) {

        public static OrderResponse from(Order order) {
            var customer = order.getCustomer();
            return new OrderResponse(order.getId(), order.getStatus(), order.getTotal(), order.getCreatedAt(),
                    order.getUpdatedAt(), order.getExpiresAt(),
                    new CustomerSummary(customer.getId(), customer.getName(), customer.getEmail()),
                    order.getItems().stream().map(ItemResponse::from).toList(),
                    order.getHistory().stream().map(HistoryResponse::from).toList());
        }
    }
}
