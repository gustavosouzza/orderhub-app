package com.orderhub.order;

import com.orderhub.auth.AuthUser;
import com.orderhub.common.PageResponse;
import com.orderhub.order.OrderDtos.OrderResponse;
import com.orderhub.order.OrderDtos.OrderSummary;
import com.orderhub.order.OrderDtos.UpdateStatusRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/orders")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin: pedidos")
public class AdminOrderController {

    private final OrderService orderService;

    public AdminOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    @Operation(summary = "Todos os pedidos, com filtro opcional por status")
    public PageResponse<OrderSummary> list(
            @RequestParam(required = false) OrderStatus status,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return orderService.listAll(status, pageable);
    }

    @GetMapping("/summary")
    @Operation(summary = "Resumo do painel: pedidos por status, faturamento e ticket médio")
    public OrderDtos.DashboardSummary summary() {
        return orderService.summary();
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Avança o pedido para SHIPPED ou DELIVERED")
    public OrderResponse advance(@AuthenticationPrincipal AuthUser admin, @PathVariable Long id,
                                 @RequestBody @Valid UpdateStatusRequest request) {
        return orderService.advance(admin, id, request.status());
    }
}
