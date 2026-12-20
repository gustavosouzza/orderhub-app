package com.orderhub.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import com.orderhub.catalog.Product;
import com.orderhub.support.IntegrationTest;
import org.junit.jupiter.api.RepeatedTest;

/** Duas compras simultâneas da última unidade: só uma pode passar. */
class StockConcurrencyIntegrationTest extends IntegrationTest {

    @RepeatedTest(3)
    void ultimaUnidadeNaoEhVendidaDuasVezes() throws Exception {
        Product lastUnit = product("Último combo do dia", "500.00", 1);
        String customer = customerToken();
        String other = otherCustomerToken();
        String body = "{\"items\":[{\"productId\":%d,\"quantity\":1}]}".formatted(lastUnit.getId());

        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        List<Future<Integer>> results = new ArrayList<>();
        for (String token : List.of(customer, other)) {
            results.add(pool.submit(() -> {
                start.await();
                return mvc.perform(auth(json(post("/api/v1/orders"), body), token))
                        .andReturn().getResponse().getStatus();
            }));
        }
        start.countDown();

        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> result : results) {
            statuses.add(result.get());
        }
        pool.shutdown();

        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
        assertThat(products.findById(lastUnit.getId()).orElseThrow().getStock()).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM orders", Integer.class)).isEqualTo(1);
    }
}
