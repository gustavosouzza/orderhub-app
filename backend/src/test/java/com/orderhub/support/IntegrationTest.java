package com.orderhub.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;

import com.jayway.jsonpath.JsonPath;
import com.orderhub.auth.Role;
import com.orderhub.auth.User;
import com.orderhub.auth.UserRepository;
import com.orderhub.catalog.Category;
import com.orderhub.catalog.CategoryRepository;
import com.orderhub.catalog.Product;
import com.orderhub.catalog.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Base dos testes de integração: sobe a aplicação inteira contra um PostgreSQL real (Testcontainers).
 * O container é compartilhado por todas as classes para a suíte não ficar lenta.
 */
@SpringBootTest(properties = {
        "app.seed.enabled=false",
        "app.orders.expiration-check-interval=3600000",
        "app.payment.provider=fake",
        "app.mail.enabled=false"
})
@AutoConfigureMockMvc
public abstract class IntegrationTest {

    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");

    static {
        POSTGRES.start();
    }

    @Autowired
    protected MockMvc mvc;
    @Autowired
    protected JdbcTemplate jdbc;
    @Autowired
    protected UserRepository users;
    @Autowired
    protected CategoryRepository categories;
    @Autowired
    protected ProductRepository products;
    @Autowired
    protected PasswordEncoder passwordEncoder;

    protected Category snacks;

    @BeforeEach
    void resetDatabase() {
        jdbc.execute("""
                TRUNCATE processed_webhook_events, payments, order_status_history, order_items, orders,
                         products, categories, users RESTART IDENTITY CASCADE""");
        users.save(new User("Admin", "admin@test.dev", passwordEncoder.encode("admin12345"), Role.ADMIN));
        users.save(new User("Cliente", "cliente@test.dev", passwordEncoder.encode("cliente12345"), Role.CUSTOMER));
        users.save(new User("Outro", "outro@test.dev", passwordEncoder.encode("outro12345"), Role.CUSTOMER));
        snacks = categories.save(new Category("Lanches"));
    }

    protected Product product(String name, String price, int stock) {
        return products.save(new Product(name, null, new BigDecimal(price), stock, null, snacks));
    }

    protected String adminToken() throws Exception {
        return login("admin@test.dev", "admin12345");
    }

    protected String customerToken() throws Exception {
        return login("cliente@test.dev", "cliente12345");
    }

    protected String otherCustomerToken() throws Exception {
        return login("outro@test.dev", "outro12345");
    }

    protected String login(String email, String password) throws Exception {
        String body = mvc.perform(json(post("/api/v1/auth/login"),
                        "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    protected static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder builder, String body) {
        return builder.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    protected static MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder builder, String token) {
        return builder.header("Authorization", "Bearer " + token);
    }
}
