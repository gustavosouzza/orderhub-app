package com.orderhub.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI orderHubOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("OrderHub API")
                        .version("1.0.0")
                        .description("""
                                API de pedidos e pagamentos. Faça login em POST /api/v1/auth/login, \
                                copie o accessToken e clique em Authorize.

                                Contas de demonstração: cliente@orderhub.dev / cliente123 e \
                                admin@orderhub.dev / admin123."""))
                .components(new Components().addSecuritySchemes("bearer",
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearer"));
    }
}
