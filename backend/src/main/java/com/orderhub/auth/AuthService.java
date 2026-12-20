package com.orderhub.auth;

import com.orderhub.auth.AuthDtos.LoginRequest;
import com.orderhub.auth.AuthDtos.RegisterRequest;
import com.orderhub.auth.AuthDtos.TokenResponse;
import com.orderhub.auth.AuthDtos.UserResponse;
import com.orderhub.common.BusinessException;
import com.orderhub.common.InvalidTokenException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, JwtService jwtService) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public TokenResponse register(RegisterRequest request) {
        String email = request.email().toLowerCase();
        if (users.existsByEmail(email)) {
            throw new BusinessException("Já existe uma conta com este e-mail");
        }
        User user = users.save(new User(request.name().trim(), email,
                passwordEncoder.encode(request.password()), Role.CUSTOMER));
        return tokensFor(user);
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest request) {
        String email = request.email().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.password()));
        User user = users.findByEmail(email).orElseThrow();
        return tokensFor(user);
    }

    @Transactional(readOnly = true)
    public TokenResponse refresh(String refreshToken) {
        Long userId = jwtService.parseRefreshToken(refreshToken);
        User user = users.findById(userId).orElseThrow(() -> new InvalidTokenException("Usuário não existe mais"));
        return tokensFor(user);
    }

    private TokenResponse tokensFor(User user) {
        return new TokenResponse(
                jwtService.generateAccessToken(user),
                jwtService.generateRefreshToken(user),
                "Bearer",
                jwtService.accessTokenTtl().toSeconds(),
                UserResponse.from(user));
    }
}
