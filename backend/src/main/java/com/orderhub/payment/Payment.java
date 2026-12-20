package com.orderhub.payment;

import java.math.BigDecimal;
import java.time.Instant;

import com.orderhub.order.Order;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", unique = true)
    private Order order;

    @Column(nullable = false)
    private String provider;

    /** Id da sessão de checkout no gateway (ex.: cs_test_... no Stripe). */
    @Column(name = "external_id", nullable = false, unique = true)
    private String externalId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "checkout_url")
    private String checkoutUrl;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "paid_at")
    private Instant paidAt;

    protected Payment() {
    }

    public Payment(Order order, String provider, CheckoutSession session, Instant now) {
        this.order = order;
        this.provider = provider;
        this.amount = order.getTotal();
        restart(session, now);
    }

    /** Troca a sessão de checkout quando a anterior expirou no gateway. */
    public void restart(CheckoutSession session, Instant now) {
        this.externalId = session.externalId();
        this.checkoutUrl = session.url();
        this.status = PaymentStatus.PENDING;
        this.createdAt = now;
    }

    public void markPaid(Instant now) {
        this.status = PaymentStatus.PAID;
        this.paidAt = now;
    }

    public void markExpired() {
        if (status == PaymentStatus.PENDING) {
            this.status = PaymentStatus.EXPIRED;
        }
    }

    public Long getId() {
        return id;
    }

    public Order getOrder() {
        return order;
    }

    public String getProvider() {
        return provider;
    }

    public String getExternalId() {
        return externalId;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getCheckoutUrl() {
        return checkoutUrl;
    }

    public Instant getPaidAt() {
        return paidAt;
    }
}
