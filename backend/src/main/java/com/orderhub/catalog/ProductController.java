package com.orderhub.catalog;

import java.util.List;

import com.orderhub.catalog.CatalogDtos.CategoryRequest;
import com.orderhub.catalog.CatalogDtos.CategoryResponse;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Catálogo")
public class ProductController {

    private final CatalogService catalog;

    public ProductController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/products")
    @Operation(summary = "Lista produtos ativos, com filtro por categoria e busca por nome")
    public PageResponse<ProductResponse> list(
            @RequestParam(required = false) Long category,
            @RequestParam(required = false) String q,
            @ParameterObject @PageableDefault(size = 12, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        return catalog.search(category, q, true, pageable);
    }

    @GetMapping("/products/{id}")
    @Operation(summary = "Detalhe de um produto ativo")
    public ProductResponse get(@PathVariable Long id) {
        return catalog.findActive(id);
    }

    @GetMapping("/categories")
    @Operation(summary = "Lista as categorias")
    public List<CategoryResponse> categories() {
        return catalog.listCategories();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cria uma categoria (admin)")
    public CategoryResponse createCategory(@RequestBody @Valid CategoryRequest request) {
        return catalog.createCategory(request);
    }
}
