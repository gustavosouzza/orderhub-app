-- Avaliação do pedido: uma por pedido, feita pelo cliente depois da entrega.
CREATE TABLE order_reviews (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT       NOT NULL UNIQUE REFERENCES orders (id) ON DELETE CASCADE,
    user_id     BIGINT       NOT NULL REFERENCES users (id),
    rating      INTEGER      NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     VARCHAR(500),
    created_at  TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_order_reviews_created ON order_reviews (created_at DESC);
CREATE INDEX idx_order_reviews_rating ON order_reviews (rating);
