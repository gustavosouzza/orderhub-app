package com.orderhub.auth;

import com.orderhub.auth.AuthDtos.UserResponse;
import com.orderhub.common.NotFoundException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Usuários")
public class UserController {

    private final UserRepository users;

    public UserController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/me")
    @Operation(summary = "Dados do usuário logado")
    public UserResponse me(@AuthenticationPrincipal AuthUser authUser) {
        return users.findById(authUser.id())
                .map(UserResponse::from)
                .orElseThrow(() -> new NotFoundException("Usuário", authUser.id()));
    }
}
