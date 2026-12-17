package com.orderhub.support;

import java.lang.reflect.Field;
import java.math.BigDecimal;

import com.orderhub.auth.Role;
import com.orderhub.auth.User;
import com.orderhub.catalog.Category;
import com.orderhub.catalog.Product;

/** Monta entidades para testes de unidade, preenchendo o id como o banco faria. */
public final class TestData {

    private TestData() {
    }

    public static User customer(long id) {
        return withId(new User("Cliente " + id, "cliente" + id + "@test.dev", "hash", Role.CUSTOMER), id);
    }

    public static Product product(long id, String price, int stock) {
        Category category = withId(new Category("Lanches"), 1L);
        return withId(new Product("Produto " + id, "desc", new BigDecimal(price), stock, null, category), id);
    }

    public static <T> T withId(T entity, long id) {
        try {
            Field field = entity.getClass().getDeclaredField("id");
            field.setAccessible(true);
            field.set(entity, id);
            return entity;
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
