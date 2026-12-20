package com.orderhub.order;

import java.time.Instant;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = "customer")
    Page<Order> findByCustomerId(Long customerId, Pageable pageable);

    @EntityGraph(attributePaths = "customer")
    Page<Order> findByStatus(OrderStatus status, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "customer")
    Page<Order> findAll(Pageable pageable);

    /** Quantidade e soma dos totais de pedidos por status, para o resumo do painel admin. */
    @Query("select o.status as status, count(o) as count, coalesce(sum(o.total), 0) as total from Order o group by o.status")
    List<StatusTotals> totalsByStatus();

    interface StatusTotals {
        OrderStatus getStatus();

        long getCount();

        java.math.BigDecimal getTotal();
    }

    @Query("select o.id from Order o where o.status = com.orderhub.order.OrderStatus.PENDING_PAYMENT and o.expiresAt < :now")
    List<Long> findOverdueIds(Instant now);
}
