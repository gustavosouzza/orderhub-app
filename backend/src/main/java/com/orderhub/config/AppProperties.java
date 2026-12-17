package com.orderhub.config;

import java.time.Duration;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Jwt jwt,
        Cors cors,
        String frontendUrl,
        String publicApiUrl,
        Orders orders,
        Payment payment,
        Seed seed) {

    public record Jwt(String secret, Duration accessTokenTtl, Duration refreshTokenTtl) {
    }

    public record Cors(List<String> allowedOrigins) {
    }

    public record Orders(Duration paymentTimeout) {
    }

    public record Payment(String provider, Stripe stripe, Fake fake) {

        public record Fake(String webhookSecret) {
        }

        public record Stripe(String secretKey, String webhookSecret, String currency) {
        }
    }

    public record Seed(boolean enabled) {
    }
}
