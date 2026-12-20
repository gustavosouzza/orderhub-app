package com.orderhub.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.orderhub.catalog.Product;
import com.orderhub.payment.FakePaymentGateway;
import com.orderhub.payment.PaymentRepository;
import com.orderhub.payment.PaymentStatus;
import com.orderhub.support.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class OrderLifecycleIntegrationTest extends IntegrationTest {

    @Autowired
    private FakePaymentGateway gateway;
    @Autowired
    private PaymentRepository payments;
    @Autowired
    private OrderExpirationJob expirationJob;

    private Product burger;
    private Product fries;
    private String customer;

    @BeforeEach
    void setUp() throws Exception {
        burger = product("X-Burger", "349.90", 10);
        fries = product("Batata", "99.90", 2);
        customer = customerToken();
    }

    @Test
    void criarPedidoReservaEstoqueECalculaTotalNoServidor() throws Exception {
        mvc.perform(auth(json(post("/api/v1/orders"), items(burger.getId(), 2, fries.getId(), 1)), customer))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.total").value(799.70))
                .andExpect(jsonPath("$.items.length()").value(2));

        assertThat(stockOf(burger)).isEqualTo(8);
        assertThat(stockOf(fries)).isEqualTo(1);
    }

    @Test
    void estoqueInsuficienteDevolve409ESemReservaParcial() throws Exception {
        mvc.perform(auth(json(post("/api/v1/orders"), items(burger.getId(), 1, fries.getId(), 3)), customer))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Estoque insuficiente para Batata (disponível: 2)"));

        assertThat(stockOf(burger)).isEqualTo(10);
    }

    @Test
    void fluxoCompletoDePagamentoPorWebhook() throws Exception {
        long orderId = createOrder();

        String checkout = mvc.perform(auth(post("/api/v1/orders/" + orderId + "/checkout"), customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.provider").value("fake"))
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(checkout, "$.checkoutUrl");
        String sessionId = url.substring(url.lastIndexOf('/') + 1);

        var event = gateway.buildEvent("payment.succeeded", sessionId);
        sendWebhook(event.payload(), event.signature());

        mvc.perform(auth(get("/api/v1/orders/" + orderId), customer))
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.history[1].changedBy").value("gateway:fake"));
        assertThat(payments.findByExternalId(sessionId).orElseThrow().getStatus()).isEqualTo(PaymentStatus.PAID);

        // O mesmo evento reenviado é ignorado.
        sendWebhook(event.payload(), event.signature());
        mvc.perform(auth(get("/api/v1/orders/" + orderId), customer))
                .andExpect(jsonPath("$.history.length()").value(2));
    }

    @Test
    void paginaDeCheckoutSimuladoPagaERedirecionaParaOFront() throws Exception {
        long orderId = createOrder();
        String checkout = mvc.perform(auth(post("/api/v1/orders/" + orderId + "/checkout"), customer))
                .andReturn().getResponse().getContentAsString();
        String path = JsonPath.<String>read(checkout, "$.checkoutUrl").replace("http://localhost:8080", "");

        mvc.perform(get(path)).andExpect(status().isOk());
        mvc.perform(post(path + "/pay"))
                .andExpect(status().isSeeOther())
                .andExpect(header().string("Location", "http://localhost:5173/checkout/success?order=" + orderId));

        mvc.perform(auth(get("/api/v1/orders/" + orderId), customer)).andExpect(jsonPath("$.status").value("PAID"));
    }

    @Test
    void webhookComAssinaturaInvalidaDevolve400() throws Exception {
        long orderId = createOrder();
        mvc.perform(auth(post("/api/v1/orders/" + orderId + "/checkout"), customer));
        var event = gateway.buildEvent("payment.succeeded", payments.findAll().getFirst().getExternalId());

        mvc.perform(post("/api/v1/payments/webhook")
                        .header(FakePaymentGateway.SIGNATURE_HEADER, "assinatura-falsa")
                        .content(event.payload()))
                .andExpect(status().isBadRequest());

        mvc.perform(auth(get("/api/v1/orders/" + orderId), customer))
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"));
    }

    @Test
    void clienteNaoVePedidoDeOutroCliente() throws Exception {
        long orderId = createOrder();

        mvc.perform(auth(get("/api/v1/orders/" + orderId), otherCustomerToken())).andExpect(status().isNotFound());
        mvc.perform(auth(post("/api/v1/orders/" + orderId + "/checkout"), otherCustomerToken()))
                .andExpect(status().isNotFound());
    }

    @Test
    void cancelarDevolveEstoqueEImpedeCheckout() throws Exception {
        long orderId = createOrder();

        mvc.perform(auth(post("/api/v1/orders/" + orderId + "/cancel"), customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertThat(stockOf(burger)).isEqualTo(10);
        mvc.perform(auth(post("/api/v1/orders/" + orderId + "/checkout"), customer)).andExpect(status().isConflict());
    }

    @Test
    void adminEnviaEEntregaPedidoPago() throws Exception {
        long orderId = paidOrder();
        String admin = adminToken();

        mvc.perform(auth(json(patch("/api/v1/admin/orders/" + orderId + "/status"), "{\"status\":\"SHIPPED\"}"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHIPPED"));
        mvc.perform(auth(json(patch("/api/v1/admin/orders/" + orderId + "/status"), "{\"status\":\"DELIVERED\"}"), admin))
                .andExpect(jsonPath("$.status").value("DELIVERED"))
                .andExpect(jsonPath("$.history[3].changedBy").value("admin@test.dev"));

        mvc.perform(auth(get("/api/v1/admin/orders").param("status", "DELIVERED"), admin))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].customer.email").value("cliente@test.dev"));
    }

    @Test
    void resumoDoPainelSomaSoPedidosPagos() throws Exception {
        paidOrder();
        paidOrder();
        createOrder();

        mvc.perform(auth(get("/api/v1/admin/orders/summary"), adminToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").value(3))
                .andExpect(jsonPath("$.ordersByStatus.PAID").value(2))
                .andExpect(jsonPath("$.ordersByStatus.PENDING_PAYMENT").value(1))
                .andExpect(jsonPath("$.ordersByStatus.DELIVERED").value(0))
                .andExpect(jsonPath("$.revenue").value(699.80))
                .andExpect(jsonPath("$.averageTicket").value(349.90))
                .andExpect(jsonPath("$.awaitingDispatch").value(2));

        mvc.perform(auth(get("/api/v1/admin/orders/summary"), customer)).andExpect(status().isForbidden());
    }

    @Test
    void adminNaoEnviaPedidoSemPagamento() throws Exception {
        long orderId = createOrder();

        mvc.perform(auth(json(patch("/api/v1/admin/orders/" + orderId + "/status"), "{\"status\":\"SHIPPED\"}"),
                        adminToken()))
                .andExpect(status().isConflict());
    }

    @Test
    void pedidoVencidoExpiraEDevolveEstoque() throws Exception {
        long orderId = createOrder();
        long paidId = paidOrder();
        jdbc.update("UPDATE orders SET expires_at = now() - interval '1 minute'");

        int expired = expirationJob.expireOverdueOrders();

        assertThat(expired).isEqualTo(1);
        mvc.perform(auth(get("/api/v1/orders/" + orderId), customer)).andExpect(jsonPath("$.status").value("EXPIRED"));
        mvc.perform(auth(get("/api/v1/orders/" + paidId), customer)).andExpect(jsonPath("$.status").value("PAID"));
        assertThat(stockOf(burger)).isEqualTo(9);
    }

    @Test
    void meusPedidosListaSoOsDoCliente() throws Exception {
        createOrder();
        createOrder();
        mvc.perform(auth(json(post("/api/v1/orders"), items(burger.getId(), 1)), otherCustomerToken()));

        mvc.perform(auth(get("/api/v1/orders/me"), customer))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].itemCount").value(1));
    }

    private long createOrder() throws Exception {
        String body = mvc.perform(auth(json(post("/api/v1/orders"), items(burger.getId(), 1)), customer))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private long paidOrder() throws Exception {
        long orderId = createOrder();
        String checkout = mvc.perform(auth(post("/api/v1/orders/" + orderId + "/checkout"), customer))
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(checkout, "$.checkoutUrl");
        var event = gateway.buildEvent("payment.succeeded", url.substring(url.lastIndexOf('/') + 1));
        sendWebhook(event.payload(), event.signature());
        return orderId;
    }

    private void sendWebhook(String payload, String signature) throws Exception {
        mvc.perform(post("/api/v1/payments/webhook")
                        .header(FakePaymentGateway.SIGNATURE_HEADER, signature)
                        .content(payload))
                .andExpect(status().isOk());
    }

    private int stockOf(Product product) {
        return products.findById(product.getId()).orElseThrow().getStock();
    }

    private static String items(Object... pairs) {
        StringBuilder sb = new StringBuilder("{\"items\":[");
        for (int i = 0; i < pairs.length; i += 2) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append("{\"productId\":").append(pairs[i]).append(",\"quantity\":").append(pairs[i + 1]).append('}');
        }
        return sb.append("]}").toString();
    }
}
