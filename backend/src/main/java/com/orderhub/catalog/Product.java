package com.orderhub.catalog;

import java.math.BigDecimal;
import java.time.Instant;

import com.orderhub.common.BusinessException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private int stock;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(nullable = false)
    private boolean active = true;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    /** Lock otimista: impede que duas compras simultâneas vendam a mesma unidade. */
    @Version
    private Long version;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Product() {
    }

    public Product(String name, String description, BigDecimal price, int stock, String imageUrl, Category category) {
        this.createdAt = Instant.now();
        update(name, description, price, stock, imageUrl, category);
    }

    public void update(String name, String description, BigDecimal price, int stock, String imageUrl,
                       Category category) {
        if (price == null || price.signum() <= 0) {
            throw new BusinessException("O preço precisa ser maior que zero");
        }
        if (stock < 0) {
            throw new BusinessException("O estoque não pode ser negativo");
        }
        this.name = name.trim();
        this.description = description;
        this.price = price;
        this.stock = stock;
        this.imageUrl = imageUrl;
        this.category = category;
    }

    /** Reserva unidades para um pedido. */
    public void decreaseStock(int quantity) {
        if (!active) {
            throw new BusinessException("O produto " + name + " não está mais à venda");
        }
        if (quantity > stock) {
            throw new BusinessException("Estoque insuficiente para " + name + " (disponível: " + stock + ")");
        }
        stock -= quantity;
    }

    /** Devolve ao estoque as unidades de um pedido cancelado ou expirado. */
    public void increaseStock(int quantity) {
        stock += quantity;
    }

    public void deactivate() {
        this.active = false;
    }

    public void activate() {
        this.active = true;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public int getStock() {
        return stock;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public boolean isActive() {
        return active;
    }

    public Category getCategory() {
        return category;
    }

    public Long getVersion() {
        return version;
    }
}
