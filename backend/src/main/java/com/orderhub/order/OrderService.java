package com.orderhub.order;

import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import com.orderhub.auth.AuthUser;
import com.orderhub.auth.User;
import com.orderhub.auth.UserRepository;
import com.orderhub.catalog.Product;
import com.orderhub.catalog.ProductRepository;
import com.orderhub.common.BusinessException;
import com.orderhub.common.NotFoundException;
import com.orderhub.common.PageResponse;
import com.orderhub.config.AppProperties;
import com.orderhub.order.OrderDtos.CreateOrderRequest;
import com.orderhub.order.OrderDtos.ItemRequest;
import com.orderhub.order.OrderDtos.OrderResponse;
import com.orderhub.order.OrderDtos.OrderSummary;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private final OrderRepository orders;
    private final ProductRepository products;
    private final UserRepository users;
    private final AppProperties properties;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public OrderService(OrderRepository orders, ProductRepository products, UserRepository users,
                        AppProperties properties, Clock clock, ApplicationEventPublisher events) {
        this.orders = orders;
        this.products = products;
        this.users = users;
        this.properties = properties;
        this.clock = clock;
        this.events = events;
    }

    /**
     * Cria o pedido validando preço e estoque no servidor. O estoque fica reservado até o pagamento;
     * se o pedido for cancelado ou expirar, as unidades voltam.
     */
    @Transactional
    public OrderResponse create(AuthUser authUser, CreateOrderRequest request) {
        User customer = users.findById(authUser.id())
                .orElseThrow(() -> new NotFoundException("Usuário", authUser.id()));

        Map<Long, Integer> quantities = new LinkedHashMap<>();
        for (ItemRequest item : request.items()) {
            quantities.merge(item.productId(), item.quantity(), Integer::sum);
        }

        Order order = Order.place(customer, Instant.now(clock), properties.orders().paymentTimeout());
        quantities.forEach((productId, quantity) -> {
            Product product = products.findById(productId)
                    .orElseThrow(() -> new NotFoundException("Produto", productId));
            order.addItem(product, quantity);
        });

        // flush aqui faz o lock otimista do estoque falhar dentro do método, com uma mensagem clara.
        Order saved = orders.saveAndFlush(order);
        log.info("Pedido {} criado por {} no valor de {}", saved.getId(), customer.getEmail(), saved.getTotal());
        events.publishEvent(new OrderStatusChanged(saved.getId(), saved.getStatus()));
        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderSummary> listMine(AuthUser authUser, Pageable pageable) {
        return PageResponse.of(orders.findByCustomerId(authUser.id(), pageable), OrderSummary::from);
    }

    @Transactional(readOnly = true)
    public OrderResponse find(AuthUser authUser, Long orderId) {
        return OrderResponse.from(getAccessible(authUser, orderId));
    }

    @Transactional
    public OrderResponse cancel(AuthUser authUser, Long orderId) {
        Order order = getAccessible(authUser, orderId);
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new BusinessException("Só pedidos aguardando pagamento podem ser cancelados");
        }
        order.cancel(authUser.email(), Instant.now(clock));
        log.info("Pedido {} cancelado por {}", orderId, authUser.email());
        events.publishEvent(new OrderStatusChanged(orderId, order.getStatus()));
        return OrderResponse.from(order);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderSummary> listAll(OrderStatus status, Pageable pageable) {
        var page = status == null ? orders.findAll(pageable) : orders.findByStatus(status, pageable);
        return PageResponse.of(page, OrderSummary::from);
    }

    @Transactional(readOnly = true)
    public OrderDtos.DashboardSummary summary() {
        java.util.Map<OrderStatus, Long> byStatus = new java.util.EnumMap<>(OrderStatus.class);
        for (OrderStatus status : OrderStatus.values()) {
            byStatus.put(status, 0L);
        }
        java.math.BigDecimal revenue = java.math.BigDecimal.ZERO;
        long paidOrders = 0;
        long total = 0;
        for (var row : orders.totalsByStatus()) {
            byStatus.put(row.getStatus(), row.getCount());
            total += row.getCount();
            if (PAID_STATUSES.contains(row.getStatus())) {
                revenue = revenue.add(row.getTotal());
                paidOrders += row.getCount();
            }
        }
        java.math.BigDecimal average = paidOrders == 0 ? java.math.BigDecimal.ZERO
                : revenue.divide(java.math.BigDecimal.valueOf(paidOrders), 2, java.math.RoundingMode.HALF_UP);
        return new OrderDtos.DashboardSummary(total, byStatus, revenue, average, byStatus.get(OrderStatus.PAID));
    }

    private static final java.util.Set<OrderStatus> PAID_STATUSES =
            java.util.EnumSet.of(OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED);

    /** O admin só avança o pedido na logística: PAID → SHIPPED → DELIVERED. */
    @Transactional
    public OrderResponse advance(AuthUser admin, Long orderId, OrderStatus target) {
        Order order = getOrder(orderId);
        Instant now = Instant.now(clock);
        switch (target) {
            case SHIPPED -> order.ship(admin.email(), now);
            case DELIVERED -> order.deliver(admin.email(), now);
            default -> throw new BusinessException("O admin só pode marcar pedidos como SHIPPED ou DELIVERED");
        }
        events.publishEvent(new OrderStatusChanged(orderId, order.getStatus()));
        return OrderResponse.from(order);
    }

    /** Expira um pedido vencido. Chamado pelo agendador, um pedido por transação. */
    @Transactional
    public boolean expireIfOverdue(Long orderId) {
        Order order = getOrder(orderId);
        Instant now = Instant.now(clock);
        if (!order.isPaymentOverdue(now)) {
            return false;
        }
        order.expire(now);
        log.info("Pedido {} expirou sem pagamento", orderId);
        events.publishEvent(new OrderStatusChanged(orderId, order.getStatus()));
        return true;
    }

    Order getAccessible(AuthUser authUser, Long orderId) {
        Order order = getOrder(orderId);
        if (!authUser.isAdmin() && !order.isOwnedBy(authUser.id())) {
            // 404 em vez de 403 para não revelar que o pedido existe.
            throw new NotFoundException("Pedido", orderId);
        }
        return order;
    }

    private Order getOrder(Long orderId) {
        return orders.findById(orderId).orElseThrow(() -> new NotFoundException("Pedido", orderId));
    }
}
