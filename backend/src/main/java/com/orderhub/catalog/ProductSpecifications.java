package com.orderhub.catalog;

import org.springframework.data.jpa.domain.Specification;

final class ProductSpecifications {

    private ProductSpecifications() {
    }

    static Specification<Product> filter(Long categoryId, String query, boolean onlyActive) {
        return (root, cq, cb) -> {
            var predicate = cb.conjunction();
            if (onlyActive) {
                predicate = cb.and(predicate, cb.isTrue(root.get("active")));
            }
            if (categoryId != null) {
                predicate = cb.and(predicate, cb.equal(root.get("category").get("id"), categoryId));
            }
            if (query != null && !query.isBlank()) {
                String like = "%" + query.trim().toLowerCase() + "%";
                predicate = cb.and(predicate, cb.like(cb.lower(root.get("name")), like));
            }
            return predicate;
        };
    }
}
