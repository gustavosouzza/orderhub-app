package com.orderhub.order;

import com.orderhub.auth.AuthUser;
import com.orderhub.common.PageResponse;
import com.orderhub.order.OrderDtos.CreateOrderRequest;
import com.orderhub.order.OrderDtos.OrderResponse;
import com.orderhub.order.OrderDtos.OrderSummary;
import com.orderhub.payment.PaymentDtos.CheckoutResponse;
import com.orderhub.payment.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/orders")
@Tag(name = "Pedidos")
public class OrderController {

    private final OrderService orderService;
    private final PaymentService paymentService;

    public OrderController(OrderService orderService, PaymentService paymentService) {
        this.orderService = orderService;
        this.paymentService = paymentService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um pedido a partir dos itens do carrinho e reserva o estoque")
    public OrderResponse create(@AuthenticationPrincipal AuthUser user, @RequestBody @Valid CreateOrderRequest request) {
        return orderService.create(user, request);
    }

    @GetMapping("/me")
    @Operation(summary = "Meus pedidos, do mais recente para o mais antigo")
    public PageResponse<OrderSummary> mine(
            @AuthenticationPrincipal AuthUser user,
            @ParameterObject @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return orderService.listMine(user, pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe do pedido com itens e histórico de status")
    public OrderResponse get(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return orderService.find(user, id);
    }

    @PostMapping("/{id}/cancel")
    @Operation(summary = "Cancela um pedido que ainda não foi pago e devolve o estoque")
    public OrderResponse cancel(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return orderService.cancel(user, id);
    }

    @PostMapping("/{id}/checkout")
    @Operation(summary = "Abre o checkout no gateway de pagamento e devolve a URL para redirecionar o cliente")
    public CheckoutResponse checkout(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return paymentService.startCheckout(user, id);
    }
}
