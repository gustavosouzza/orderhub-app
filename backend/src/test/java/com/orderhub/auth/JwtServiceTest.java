package com.orderhub.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;

import com.orderhub.common.InvalidTokenException;
import com.orderhub.config.AppProperties;
import com.orderhub.support.TestData;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String SECRET = "a-very-long-test-secret-with-more-than-32-bytes";

    private final JwtService jwt = service(SECRET, Duration.ofMinutes(15));

    @Test
    void accessTokenCarregaIdEmailEPerfil() {
        User user = TestData.withId(new User("Ana", "Ana@Test.dev", "hash", Role.ADMIN), 42L);

        AuthUser parsed = jwt.parseAccessToken(jwt.generateAccessToken(user));

        assertThat(parsed).isEqualTo(new AuthUser(42L, "ana@test.dev", Role.ADMIN));
    }

    @Test
    void refreshTokenNaoServeComoAccessToken() {
        User user = TestData.customer(1);

        assertThatThrownBy(() -> jwt.parseAccessToken(jwt.generateRefreshToken(user)))
                .isInstanceOf(InvalidTokenException.class);
        assertThat(jwt.parseRefreshToken(jwt.generateRefreshToken(user))).isEqualTo(1L);
    }

    @Test
    void recusaTokenAssinadoComOutroSegredo() {
        String foreign = service("another-very-long-secret-with-more-than-32-bytes", Duration.ofMinutes(15))
                .generateAccessToken(TestData.customer(1));

        assertThatThrownBy(() -> jwt.parseAccessToken(foreign)).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void recusaTokenExpirado() {
        String expired = service(SECRET, Duration.ofSeconds(-5)).generateAccessToken(TestData.customer(1));

        assertThatThrownBy(() -> jwt.parseAccessToken(expired)).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void exigeSegredoDePeloMenos32Bytes() {
        assertThatThrownBy(() -> service("curto", Duration.ofMinutes(1))).isInstanceOf(IllegalStateException.class);
    }

    private static JwtService service(String secret, Duration ttl) {
        return new JwtService(new AppProperties(new AppProperties.Jwt(secret, ttl, Duration.ofDays(7)),
                null, null, null, null, null, null));
    }
}
