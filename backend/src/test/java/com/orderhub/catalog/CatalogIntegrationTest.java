package com.orderhub.catalog;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.orderhub.support.IntegrationTest;
import org.junit.jupiter.api.Test;

class CatalogIntegrationTest extends IntegrationTest {

    @Test
    void catalogoPublicoFiltraPorNomeECategoria() throws Exception {
        Category drinks = categories.save(new Category("Bebidas"));
        product("X-Burger artesanal", "300.00", 5);
        product("Batata frita", "150.00", 5);
        products.save(new Product("Milkshake", null, new java.math.BigDecimal("400.00"), 2, null, drinks));

        mvc.perform(get("/api/v1/products").param("q", "BATATA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].name", contains("Batata frita")));

        mvc.perform(get("/api/v1/products").param("category", drinks.getId().toString()))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].category.name").value("Bebidas"));

        mvc.perform(get("/api/v1/products").param("sort", "price,desc"))
                .andExpect(jsonPath("$.content[*].name", contains("Milkshake", "X-Burger artesanal", "Batata frita")));
    }

    @Test
    void adminCriaEAtualizaProduto() throws Exception {
        String token = adminToken();
        String body = """
                {"name":"Coxinha","description":"6 unidades","price":199.90,"stock":10,"categoryId":%d}"""
                .formatted(snacks.getId());

        mvc.perform(auth(json(post("/api/v1/admin/products"), body), token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.price").value(199.90))
                .andExpect(jsonPath("$.active").value(true));

        Long id = products.findAll().getFirst().getId();
        mvc.perform(auth(json(put("/api/v1/admin/products/" + id), body.replace("199.90", "179.90")), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(179.90));
    }

    @Test
    void produtoComPrecoInvalidoDevolve400() throws Exception {
        String body = """
                {"name":"Coxinha","price":0,"stock":10,"categoryId":%d}""".formatted(snacks.getId());

        mvc.perform(auth(json(post("/api/v1/admin/products"), body), adminToken()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.price").exists());
    }

    @Test
    void clienteNaoPodeCriarProduto() throws Exception {
        String body = """
                {"name":"Coxinha","price":10,"stock":10,"categoryId":%d}""".formatted(snacks.getId());

        mvc.perform(auth(json(post("/api/v1/admin/products"), body), customerToken()))
                .andExpect(status().isForbidden());
    }

    @Test
    void produtoDesativadoSomeDoCatalogoMasContinuaNoAdmin() throws Exception {
        Product webcam = product("Coxinha", "100.00", 3);

        mvc.perform(auth(delete("/api/v1/admin/products/" + webcam.getId()), adminToken()))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/v1/products")).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/v1/products/" + webcam.getId())).andExpect(status().isNotFound());
        mvc.perform(auth(get("/api/v1/admin/products"), adminToken()))
                .andExpect(jsonPath("$.content[0].active").value(false));
    }

    @Test
    void categoriaRepetidaDevolve409() throws Exception {
        mvc.perform(auth(json(post("/api/v1/categories"), "{\"name\":\"lanches\"}"), adminToken()))
                .andExpect(status().isConflict());
    }
}
