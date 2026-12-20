package com.orderhub.order;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import com.orderhub.auth.User;
import com.orderhub.catalog.Product;
import com.orderhub.common.BusinessException;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

/**
 * Agregado do pedido. O status só muda pelos métodos de domínio abaixo, que conferem a transição
 * e registram cada mudança no histórico.
 */
@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User customer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal total;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("changedAt, id")
    private List<OrderStatusHistory> history = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** Até quando o pedido espera o pagamento antes de expirar. */
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Version
    private Long version;

    protected Order() {
    }

    private Order(User customer, Instant now, Duration paymentTimeout) {
        this.customer = customer;
        this.status = OrderStatus.PENDING_PAYMENT;
        this.total = BigDecimal.ZERO;
        this.createdAt = now;
        this.updatedAt = now;
        this.expiresAt = now.plus(paymentTimeout);
        this.history.add(new OrderStatusHistory(this, null, OrderStatus.PENDING_PAYMENT, customer.getEmail(), now));
    }

    public static Order place(User customer, Instant now, Duration paymentTimeout) {
        return new Order(customer, now, paymentTimeout);
    }

    /** Adiciona um item reservando o estoque do produto. */
    public void addItem(Product product, int quantity) {
        if (status != OrderStatus.PENDING_PAYMENT) {
            throw new BusinessException("Só é possível adicionar itens a pedidos pendentes");
        }
        product.decreaseStock(quantity);
        OrderItem item = new OrderItem(this, product, quantity);
        items.add(item);
        total = total.add(item.subtotal());
    }

    public void markAsPaid(String changedBy, Instant now) {
        transitionTo(OrderStatus.PAID, changedBy, now);
    }

    public void ship(String changedBy, Instant now) {
        transitionTo(OrderStatus.SHIPPED, changedBy, now);
    }

    public void deliver(String changedBy, Instant now) {
        transitionTo(OrderStatus.DELIVERED, changedBy, now);
    }

    public void cancel(String changedBy, Instant now) {
        transitionTo(OrderStatus.CANCELLED, changedBy, now);
        releaseStock();
    }

    public void expire(Instant now) {
        transitionTo(OrderStatus.EXPIRED, "system", now);
        releaseStock();
    }

    /** O checkout do gateway pode ficar aberto mais tempo que o prazo original; o pedido espera por ele. */
    public void extendPaymentDeadline(Instant until) {
        if (until.isAfter(expiresAt)) {
            expiresAt = until;
        }
    }

    public boolean isOwnedBy(Long userId) {
        return customer.getId().equals(userId);
    }

    public boolean isPaymentOverdue(Instant now) {
        return status == OrderStatus.PENDING_PAYMENT && now.isAfter(expiresAt);
    }

    private void releaseStock() {
        items.forEach(item -> item.getProduct().increaseStock(item.getQuantity()));
    }

    private void transitionTo(OrderStatus target, String changedBy, Instant now) {
        if (!status.canTransitionTo(target)) {
            throw new BusinessException("Não é possível mudar o pedido de " + status + " para " + target);
        }
        history.add(new OrderStatusHistory(this, status, target, changedBy, now));
        status = target;
        updatedAt = now;
    }

    public Long getId() {
        return id;
    }

    public User getCustomer() {
        return customer;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public List<OrderItem> getItems() {
        return Collections.unmodifiableList(items);
    }

    public List<OrderStatusHistory> getHistory() {
        return Collections.unmodifiableList(history);
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }
}
