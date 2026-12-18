ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS delivery_address_id INTEGER
        REFERENCES customer_addresses(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS delivery_recipient_name VARCHAR(150),
    ADD COLUMN IF NOT EXISTS delivery_mobile VARCHAR(30),
    ADD COLUMN IF NOT EXISTS delivery_address TEXT,
    ADD COLUMN IF NOT EXISTS delivery_postal_code VARCHAR(15);

CREATE INDEX IF NOT EXISTS ix_orders_delivery_address_id
    ON orders(delivery_address_id);