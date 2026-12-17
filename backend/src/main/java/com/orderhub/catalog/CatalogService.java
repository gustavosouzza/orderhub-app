package com.orderhub.catalog;

import java.util.List;

import com.orderhub.catalog.CatalogDtos.CategoryRequest;
import com.orderhub.catalog.CatalogDtos.CategoryResponse;
import com.orderhub.catalog.CatalogDtos.ProductRequest;
import com.orderhub.catalog.CatalogDtos.ProductResponse;
import com.orderhub.common.BusinessException;
import com.orderhub.common.NotFoundException;
import com.orderhub.common.PageResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CatalogService {

    private final ProductRepository products;
    private final CategoryRepository categories;

    public CatalogService(ProductRepository products, CategoryRepository categories) {
        this.products = products;
        this.categories = categories;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> search(Long categoryId, String query, boolean onlyActive, Pageable pageable) {
        return PageResponse.of(
                products.findAll(ProductSpecifications.filter(categoryId, query, onlyActive), pageable),
                ProductResponse::from);
    }

    @Transactional(readOnly = true)
    public ProductResponse findActive(Long id) {
        Product product = getProduct(id);
        if (!product.isActive()) {
            throw new NotFoundException("Produto", id);
        }
        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Product product = new Product(request.name(), request.description(), request.price(), request.stock(),
                request.imageUrl(), getCategory(request.categoryId()));
        return ProductResponse.from(products.save(product));
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = getProduct(id);
        product.update(request.name(), request.description(), request.price(), request.stock(),
                request.imageUrl(), getCategory(request.categoryId()));
        return ProductResponse.from(product);
    }

    /** Soft delete: o produto some do catálogo, mas pedidos antigos continuam íntegros. */
    @Transactional
    public void deactivate(Long id) {
        getProduct(id).deactivate();
    }

    @Transactional
    public ProductResponse activate(Long id) {
        Product product = getProduct(id);
        product.activate();
        return ProductResponse.from(product);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listCategories() {
        return categories.findAllByOrderByNameAsc().stream().map(CategoryResponse::from).toList();
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        if (categories.existsByNameIgnoreCase(request.name().trim())) {
            throw new BusinessException("Já existe uma categoria com este nome");
        }
        return CategoryResponse.from(categories.save(new Category(request.name())));
    }

    private Product getProduct(Long id) {
        return products.findById(id).orElseThrow(() -> new NotFoundException("Produto", id));
    }

    private Category getCategory(Long id) {
        return categories.findById(id).orElseThrow(() -> new NotFoundException("Categoria", id));
    }
}
