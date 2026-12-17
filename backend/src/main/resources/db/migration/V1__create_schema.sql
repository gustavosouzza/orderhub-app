CREATE TABLE users (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    email       VARCHAR(160) NOT NULL UNIQUE,
    password    VARCHAR(100) NOT NULL,
    role        VARCHAR(20)  NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id    BIGSERIAL PRIMARY KEY,
    name  VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE products (
    id           BIGSERIAL PRIMARY KEY,
    name         VARCHAR(120)   NOT NULL,
    description  VARCHAR(1000),
    price        NUMERIC(12, 2) NOT NULL CHECK (price > 0),
    stock        INTEGER        NOT NULL CHECK (stock >= 0),
    image_url    VARCHAR(500),
    active       BOOLEAN        NOT NULL DEFAULT TRUE,
    category_id  BIGINT         NOT NULL REFERENCES categories (id),
    version      BIGINT         NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX idx_products_category ON products (category_id);

CREATE TABLE orders (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT         NOT NULL REFERENCES users (id),
    status      VARCHAR(30)    NOT NULL,
    total       NUMERIC(12, 2) NOT NULL,
    created_at  TIMESTAMPTZ    NOT NULL,
    updated_at  TIMESTAMPTZ    NOT NULL,
    expires_at  TIMESTAMPTZ    NOT NULL,
    version     BIGINT         NOT NULL DEFAULT 0
);
CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_orders_status_expires ON orders (status, expires_at);

CREATE TABLE order_items (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT         NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id  BIGINT         NOT NULL REFERENCES products (id),
    product_name VARCHAR(120)  NOT NULL,
    unit_price  NUMERIC(12, 2) NOT NULL,
    quantity    INTEGER        NOT NULL CHECK (quantity > 0)
);
CREATE INDEX idx_order_items_order ON order_items (order_id);

CREATE TABLE order_status_history (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT      NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    from_status  VARCHAR(30),
    to_status    VARCHAR(30) NOT NULL,
    changed_by   VARCHAR(160) NOT NULL,
    changed_at   TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_status_history_order ON order_status_history (order_id);

CREATE TABLE payments (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT         NOT NULL UNIQUE REFERENCES orders (id),
    provider     VARCHAR(30)    NOT NULL,
    external_id  VARCHAR(255)   NOT NULL UNIQUE,
    status       VARCHAR(30)    NOT NULL,
    amount       NUMERIC(12, 2) NOT NULL,
    checkout_url VARCHAR(1000),
    created_at   TIMESTAMPTZ    NOT NULL,
    paid_at      TIMESTAMPTZ
);

CREATE TABLE processed_webhook_events (
    event_id     VARCHAR(255) PRIMARY KEY,
    processed_at TIMESTAMPTZ  NOT NULL
);
