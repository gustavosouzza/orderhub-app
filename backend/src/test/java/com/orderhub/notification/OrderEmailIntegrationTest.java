package com.orderhub.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;

import com.jayway.jsonpath.JsonPath;
import com.orderhub.catalog.Product;
import com.orderhub.payment.FakePaymentGateway;
import com.orderhub.support.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.testcontainers.containers.GenericContainer;

/**
 * Sobe um Mailpit de verdade (o mesmo do docker compose) e confere que cada mudança de status
 * gera o e-mail certo para o cliente, consultando a caixa de entrada pela API do Mailpit.
 */
@TestPropertySource(properties = "app.mail.enabled=true")
class OrderEmailIntegrationTest extends IntegrationTest {

    @SuppressWarnings("resource")
    static final GenericContainer<?> MAILPIT = new GenericContainer<>("axllent/mailpit:v1.35")
            .withExposedPorts(1025, 8025);

    static {
        MAILPIT.start();
    }

    @DynamicPropertySource
    static void mailProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.mail.host", MAILPIT::getHost);
        registry.add("spring.mail.port", () -> MAILPIT.getMappedPort(1025));
    }

    private final HttpClient http = HttpClient.newHttpClient();

    @Autowired
    private FakePaymentGateway gateway;

    private Product burger;

    @BeforeEach
    void setUp() throws Exception {
        burger = product("X-Burger", "32.90", 10);
        http.send(HttpRequest.newBuilder(mailpit("/api/v1/messages")).DELETE().build(),
                HttpResponse.BodyHandlers.discarding());
    }

    @Test
    void clienteRecebeUmEmailACadaEtapaDoPedido() throws Exception {
        String customer = customerToken();
        long orderId = createOrder(customer);
        waitForSubjects("Recebemos seu pedido #" + orderId);

        String checkout = mvc.perform(auth(post("/api/v1/orders/" + orderId + "/checkout"), customer))
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(checkout, "$.checkoutUrl");
        var event = gateway.buildEvent("payment.succeeded", url.substring(url.lastIndexOf('/') + 1));
        mvc.perform(post("/api/v1/payments/webhook")
                        .header(FakePaymentGateway.SIGNATURE_HEADER, event.signature())
                        .content(event.payload()))
                .andExpect(status().isOk());
        waitForSubjects("Recebemos seu pedido #" + orderId, "Pagamento aprovado: pedido #" + orderId);

        mvc.perform(auth(json(patch("/api/v1/admin/orders/" + orderId + "/status"), "{\"status\":\"SHIPPED\"}"),
                adminToken())).andExpect(status().isOk());
        List<String> subjects = waitForSubjects("Recebemos seu pedido #" + orderId,
                "Pagamento aprovado: pedido #" + orderId, "Seu pedido #" + orderId + " saiu para entrega");

        assertThat(subjects).hasSize(3);
        String inbox = get("/api/v1/messages");
        assertThat(JsonPath.<List<String>>read(inbox, "$.messages[*].To[0].Address"))
                .containsOnly("cliente@test.dev");
        assertThat(htmlOf("Seu pedido #" + orderId + " saiu para entrega")).contains("Saiu para entrega!", "X-Burger", "R$ 32,90", "/orders/" + orderId);
    }

    @Test
    void cancelarPedidoAvisaQueNadaFoiCobrado() throws Exception {
        String customer = customerToken();
        long orderId = createOrder(customer);
        mvc.perform(auth(post("/api/v1/orders/" + orderId + "/cancel"), customer)).andExpect(status().isOk());

        waitForSubjects("Recebemos seu pedido #" + orderId, "Pedido #" + orderId + " cancelado");
        assertThat(htmlOf("Pedido #" + orderId + " cancelado")).contains("nenhum valor foi cobrado");
    }

    private long createOrder(String token) throws Exception {
        String body = mvc.perform(auth(json(post("/api/v1/orders"),
                        "{\"items\":[{\"productId\":%d,\"quantity\":1}]}".formatted(burger.getId())), token))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    /** Os e-mails saem em outra thread: espera até a caixa ter exatamente os assuntos esperados. */
    private List<String> waitForSubjects(String... expected) throws Exception {
        List<String> subjects = List.of();
        for (int i = 0; i < 50; i++) {
            subjects = JsonPath.read(get("/api/v1/messages"), "$.messages[*].Subject");
            if (subjects.size() >= expected.length) {
                break;
            }
            Thread.sleep(100);
        }
        assertThat(subjects).containsExactlyInAnyOrder(expected);
        return subjects;
    }

    private String htmlOf(String subject) throws Exception {
        List<String> ids = JsonPath.read(get("/api/v1/messages"), "$.messages[?(@.Subject == '" + subject + "')].ID");
        return JsonPath.read(get("/api/v1/message/" + ids.getFirst()), "$.HTML");
    }

    private String get(String path) throws Exception {
        return http.send(HttpRequest.newBuilder(mailpit(path)).build(), HttpResponse.BodyHandlers.ofString()).body();
    }

    private static URI mailpit(String path) {
        return URI.create("http://" + MAILPIT.getHost() + ":" + MAILPIT.getMappedPort(8025) + path);
    }
}
