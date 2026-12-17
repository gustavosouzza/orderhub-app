package com.orderhub.catalog;

import com.orderhub.catalog.CatalogDtos.ProductRequest;
import com.orderhub.catalog.CatalogDtos.ProductResponse;
import com.orderhub.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/products")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin: produtos")
public class AdminProductController {

    private final CatalogService catalog;

    public AdminProductController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping
    @Operation(summary = "Lista todos os produtos, inclusive os desativados")
    public PageResponse<ProductResponse> list(
            @RequestParam(required = false) Long category,
            @RequestParam(required = false) String q,
            @ParameterObject @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return catalog.search(category, q, false, pageable);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria um produto")
    public ProductResponse create(@RequestBody @Valid ProductRequest request) {
        return catalog.create(request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualiza um produto e o estoque")
    public ProductResponse update(@PathVariable Long id, @RequestBody @Valid ProductRequest request) {
        return catalog.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativa um produto (soft delete)")
    public void deactivate(@PathVariable Long id) {
        catalog.deactivate(id);
    }

    @PatchMapping("/{id}/activate")
    @Operation(summary = "Reativa um produto")
    public ProductResponse activate(@PathVariable Long id) {
        return catalog.activate(id);
    }
}
