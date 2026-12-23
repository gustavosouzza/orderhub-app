package com.orderhub.review;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.orderhub.catalog.Product;
import com.orderhub.payment.FakePaymentGateway;
import com.orderhub.support.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class ReviewIntegrationTest extends IntegrationTest {

    @Autowired
    private FakePaymentGateway gateway;

    private Product burger;
    private String customer;

    @BeforeEach
    void setUp() throws Exception {
        burger = product("X-Burger", "32.90", 10);
        customer = customerToken();
    }

    @Test
    void clienteAvaliaPedidoEntregue() throws Exception {
        long orderId = deliveredOrder();

        mvc.perform(auth(get(reviewUrl(orderId)), customer))
                .andExpect(status().isNoContent());

        mvc.perform(auth(json(post(reviewUrl(orderId)), "{\"rating\":5,\"comment\":\"Chegou quentinho!\"}"), customer))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderId").value(orderId))
                .andExpect(jsonPath("$.rating").value(5))
                .andExpect(jsonPath("$.comment").value("Chegou quentinho!"))
                .andExpect(jsonPath("$.customerName").value("Cliente"));

        mvc.perform(auth(get(reviewUrl(orderId)), customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(5));
        mvc.perform(auth(get(reviewUrl(orderId)), adminToken()))
                .andExpect(status().isOk());
    }

    @Test
    void pedidoSoPodeSerAvaliadoUmaVez() throws Exception {
        long orderId = deliveredOrder();
        mvc.perform(auth(json(post(reviewUrl(orderId)), "{\"rating\":4}"), customer)).andExpect(status().isCreated());

        mvc.perform(auth(json(post(reviewUrl(orderId)), "{\"rating\":1}"), customer))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Este pedido já foi avaliado"));
    }

    @Test
    void naoAvaliaPedidoAntesDaEntrega() throws Exception {
        long orderId = createOrder();

        mvc.perform(auth(json(post(reviewUrl(orderId)), "{\"rating\":5}"), customer))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Só é possível avaliar pedidos entregues"));
    }

    @Test
    void notaForaDaFaixaDevolve400() throws Exception {
        long orderId = deliveredOrder();

        mvc.perform(auth(json(post(reviewUrl(orderId)), "{\"rating\":6}"), customer))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.rating").exists());
        mvc.perform(auth(json(post(reviewUrl(orderId)), "{}"), customer))
                .andExpect(status().isBadRequest());
    }

    @Test
    void ninguemAvaliaPedidoDeOutraPessoa() throws Exception {
        long orderId = deliveredOrder();

        mvc.perform(auth(json(post(reviewUrl(orderId)), "{\"rating\":1}"), otherCustomerToken()))
                .andExpect(status().isNotFound());
        mvc.perform(auth(json(post(reviewUrl(orderId)), "{\"rating\":1}"), adminToken()))
                .andExpect(status().isNotFound());
        mvc.perform(auth(get(reviewUrl(orderId)), otherCustomerToken()))
                .andExpect(status().isNotFound());
    }

    @Test
    void semLoginDevolve401() throws Exception {
        long orderId = deliveredOrder();

        mvc.perform(json(post(reviewUrl(orderId)), "{\"rating\":5}")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminVeAvaliacoesEMedia() throws Exception {
        review(deliveredOrder(), 5, "Perfeito");
        review(deliveredOrder(), 4, null);
        review(deliveredOrder(), 2, "Demorou");
        String admin = adminToken();

        mvc.perform(auth(get("/api/v1/admin/reviews/summary"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalReviews").value(3))
                .andExpect(jsonPath("$.averageRating").value(3.7))
                .andExpect(jsonPath("$.countByRating.5").value(1))
                .andExpect(jsonPath("$.countByRating.3").value(0))
                .andExpect(jsonPath("$.countByRating.2").value(1));

        mvc.perform(auth(get("/api/v1/admin/reviews"), admin))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[0].comment").value("Demorou"))
                .andExpect(jsonPath("$.content[0].customerEmail").value("cliente@test.dev"))
                .andExpect(jsonPath("$.content[0].orderTotal").value(32.90));

        mvc.perform(auth(get("/api/v1/admin/reviews").param("rating", "5"), admin))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].comment").value("Perfeito"));
    }

    @Test
    void resumoSemAvaliacoesTemMediaZero() throws Exception {
        mvc.perform(auth(get("/api/v1/admin/reviews/summary"), adminToken()))
                .andExpect(jsonPath("$.totalReviews").value(0))
                .andExpect(jsonPath("$.averageRating").value(0));
    }

    @Test
    void clienteNaoAcessaAvaliacoesDoPainel() throws Exception {
        mvc.perform(auth(get("/api/v1/admin/reviews"), customer)).andExpect(status().isForbidden());
        mvc.perform(auth(get("/api/v1/admin/reviews/summary"), customer)).andExpect(status().isForbidden());
    }

    private void review(long orderId, int rating, String comment) throws Exception {
        String body = comment == null ? "{\"rating\":%d}".formatted(rating)
                : "{\"rating\":%d,\"comment\":\"%s\"}".formatted(rating, comment);
        mvc.perform(auth(json(post(reviewUrl(orderId)), body), customer)).andExpect(status().isCreated());
    }

    private static String reviewUrl(long orderId) {
        return "/api/v1/orders/" + orderId + "/review";
    }

    private long createOrder() throws Exception {
        String body = mvc.perform(auth(json(post("/api/v1/orders"),
                        "{\"items\":[{\"productId\":%d,\"quantity\":1}]}".formatted(burger.getId())), customer))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private long deliveredOrder() throws Exception {
        long orderId = createOrder();
        String checkout = mvc.perform(auth(post("/api/v1/orders/" + orderId + "/checkout"), customer))
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(checkout, "$.checkoutUrl");
        var event = gateway.buildEvent("payment.succeeded", url.substring(url.lastIndexOf('/') + 1));
        mvc.perform(post("/api/v1/payments/webhook")
                        .header(FakePaymentGateway.SIGNATURE_HEADER, event.signature())
                        .content(event.payload()))
                .andExpect(status().isOk());

        String admin = adminToken();
        for (String next : new String[] {"SHIPPED", "DELIVERED"}) {
            mvc.perform(auth(json(patch("/api/v1/admin/orders/" + orderId + "/status"),
                            "{\"status\":\"%s\"}".formatted(next)), admin))
                    .andExpect(status().isOk());
        }
        return orderId;
    }
}
