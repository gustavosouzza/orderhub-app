package com.orderhub.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.orderhub.support.IntegrationTest;
import org.junit.jupiter.api.Test;

class AuthIntegrationTest extends IntegrationTest {

    @Test
    void cadastroCriaClienteEDevolveTokens() throws Exception {
        mvc.perform(json(post("/api/v1/auth/register"),
                        "{\"name\":\"Maria\",\"email\":\"Maria@Test.dev\",\"password\":\"senha-forte-1\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isString())
                .andExpect(jsonPath("$.refreshToken").isString())
                .andExpect(jsonPath("$.user.email").value("maria@test.dev"))
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"));
    }

    @Test
    void cadastroComEmailRepetidoDevolve409() throws Exception {
        mvc.perform(json(post("/api/v1/auth/register"),
                        "{\"name\":\"X\",\"email\":\"cliente@test.dev\",\"password\":\"senha-forte-1\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Já existe uma conta com este e-mail"));
    }

    @Test
    void cadastroInvalidoListaOsCamposComErro() throws Exception {
        mvc.perform(json(post("/api/v1/auth/register"), "{\"name\":\"\",\"email\":\"nao-e-email\",\"password\":\"123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void loginComSenhaErradaDevolve401() throws Exception {
        mvc.perform(json(post("/api/v1/auth/login"), "{\"email\":\"cliente@test.dev\",\"password\":\"errada123\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshTokenGeraNovoAccessToken() throws Exception {
        String body = mvc.perform(json(post("/api/v1/auth/login"),
                        "{\"email\":\"cliente@test.dev\",\"password\":\"cliente12345\"}"))
                .andReturn().getResponse().getContentAsString();
        String refresh = JsonPath.read(body, "$.refreshToken");

        String refreshed = mvc.perform(json(post("/api/v1/auth/refresh"), "{\"refreshToken\":\"%s\"}".formatted(refresh)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        mvc.perform(auth(get("/api/v1/users/me"), JsonPath.read(refreshed, "$.accessToken")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("cliente@test.dev"));
    }

    @Test
    void refreshTokenNaoAbreRotasProtegidas() throws Exception {
        String body = mvc.perform(json(post("/api/v1/auth/login"),
                        "{\"email\":\"cliente@test.dev\",\"password\":\"cliente12345\"}"))
                .andReturn().getResponse().getContentAsString();

        mvc.perform(auth(get("/api/v1/users/me"), JsonPath.read(body, "$.refreshToken")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rotaProtegidaSemTokenDevolve401() throws Exception {
        mvc.perform(get("/api/v1/users/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void clienteNaoAcessaRotasDeAdmin() throws Exception {
        mvc.perform(auth(get("/api/v1/admin/orders"), customerToken())).andExpect(status().isForbidden());
    }
}
