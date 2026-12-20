package com.orderhub.auth;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

import javax.crypto.SecretKey;

import com.orderhub.common.InvalidTokenException;
import com.orderhub.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    static final String ACCESS = "access";
    static final String REFRESH = "refresh";

    private final SecretKey key;
    private final Duration accessTtl;
    private final Duration refreshTtl;

    public JwtService(AppProperties properties) {
        byte[] secret = properties.jwt().secret().getBytes(StandardCharsets.UTF_8);
        if (secret.length < 32) {
            throw new IllegalStateException("JWT_SECRET precisa ter pelo menos 32 bytes");
        }
        this.key = Keys.hmacShaKeyFor(secret);
        this.accessTtl = properties.jwt().accessTokenTtl();
        this.refreshTtl = properties.jwt().refreshTokenTtl();
    }

    public String generateAccessToken(User user) {
        return generate(user, ACCESS, accessTtl);
    }

    public String generateRefreshToken(User user) {
        return generate(user, REFRESH, refreshTtl);
    }

    public Duration accessTokenTtl() {
        return accessTtl;
    }

    public AuthUser parseAccessToken(String token) {
        Claims claims = parse(token, ACCESS);
        return new AuthUser(claims.get("uid", Long.class), claims.getSubject(),
                Role.valueOf(claims.get("role", String.class)));
    }

    public Long parseRefreshToken(String token) {
        return parse(token, REFRESH).get("uid", Long.class);
    }

    private String generate(User user, String type, Duration ttl) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(user.getEmail())
                .claim("uid", user.getId())
                .claim("role", user.getRole().name())
                .claim("type", type)
                .issuer("orderhub")
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(ttl)))
                .signWith(key)
                .compact();
    }

    private Claims parse(String token, String expectedType) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .requireIssuer("orderhub")
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            if (!expectedType.equals(claims.get("type", String.class))) {
                throw new InvalidTokenException("Tipo de token inválido");
            }
            return claims;
        } catch (JwtException | IllegalArgumentException ex) {
            throw new InvalidTokenException("Token inválido ou expirado");
        }
    }
}
