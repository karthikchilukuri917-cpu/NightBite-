ALTER TABLE restaurants
    ADD COLUMN IF NOT EXISTS opening_hours VARCHAR(100) NOT NULL DEFAULT 'Not set',
    ADD COLUMN IF NOT EXISTS accepting_orders BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS new_order_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS low_stock_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS expiry_alerts BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS restaurant_notifications (
    id SERIAL PRIMARY KEY,
    restaurant_id INTEGER NOT NULL
        REFERENCES restaurants(id) ON DELETE CASCADE,
    source_key VARCHAR(200) NOT NULL,
    type VARCHAR(40) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_restaurant_notifications_source
        UNIQUE (restaurant_id, source_key)
);

CREATE INDEX IF NOT EXISTS ix_restaurant_notifications_restaurant_created
    ON restaurant_notifications (restaurant_id, created_at);
