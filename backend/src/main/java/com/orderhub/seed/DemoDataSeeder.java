package com.orderhub.seed;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

import com.orderhub.auth.Role;
import com.orderhub.auth.User;
import com.orderhub.auth.UserRepository;
import com.orderhub.catalog.Category;
import com.orderhub.catalog.CategoryRepository;
import com.orderhub.catalog.Product;
import com.orderhub.catalog.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Cria contas de demonstração e um catálogo inicial quando o banco está vazio. */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final UserRepository users;
    private final CategoryRepository categories;
    private final ProductRepository products;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(UserRepository users, CategoryRepository categories, ProductRepository products,
                          PasswordEncoder passwordEncoder) {
        this.users = users;
        this.categories = categories;
        this.products = products;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.count() > 0) {
            return;
        }
        users.save(new User("Admin Demo", "admin@orderhub.dev", passwordEncoder.encode("admin123"), Role.ADMIN));
        users.save(new User("Cliente Demo", "cliente@orderhub.dev", passwordEncoder.encode("cliente123"), Role.CUSTOMER));

        Map<String, Category> byName = new LinkedHashMap<>();
        for (String name : new String[] {"Lanches", "Porções", "Bebidas", "Sobremesas"}) {
            byName.put(name, categories.save(new Category(name)));
        }

        product("X-Burger artesanal", "x-burger", "Blend de 150 g, queijo cheddar, alface, tomate e molho da casa.", "32.90", 40, byName.get("Lanches"));
        product("X-Bacon duplo", "x-bacon", "Dois blends de 120 g, bacon crocante e cheddar.", "41.90", 25, byName.get("Lanches"));
        product("Frango crispy", "frango-crispy", "Sobrecoxa empanada, maionese de alho e picles.", "29.90", 30, byName.get("Lanches"));
        product("Veggie burger", "veggie-burger", "Hambúrguer de grão-de-bico, rúcula e tomate seco.", "31.90", 4, byName.get("Lanches"));
        product("Batata frita", "batata-frita", "Porção de 400 g com sal e alecrim.", "22.00", 60, byName.get("Porções"));
        product("Onion rings", "onion-rings", "Anéis de cebola empanados com molho barbecue.", "24.90", 35, byName.get("Porções"));
        product("Coxinha de frango (6 un.)", "coxinha", "Massa de batata e recheio cremoso.", "19.90", 3, byName.get("Porções"));
        product("Refrigerante lata", "refrigerante", "350 ml, várias opções.", "6.50", 120, byName.get("Bebidas"));
        product("Suco natural de laranja", "suco-laranja", "500 ml, feito na hora.", "11.90", 50, byName.get("Bebidas"));
        product("Milkshake de chocolate", "milkshake", "400 ml com calda e chantilly.", "18.90", 20, byName.get("Bebidas"));
        product("Brownie com sorvete", "brownie", "Brownie quente com uma bola de creme.", "16.90", 15, byName.get("Sobremesas"));
        product("Petit gâteau", "petit-gateau", "Bolinho de chocolate com recheio cremoso.", "19.90", 10, byName.get("Sobremesas"));

        log.info("Dados de demonstração criados: admin@orderhub.dev / admin123 e cliente@orderhub.dev / cliente123");
    }

    private void product(String name, String photo, String description, String price, int stock, Category category) {
        products.save(new Product(name, description, new BigDecimal(price), stock, "/produtos/" + photo + ".jpg", category));
    }
}
