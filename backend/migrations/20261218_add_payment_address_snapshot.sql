ALTER TABLE payment_attempts
    ADD COLUMN IF NOT EXISTS delivery_address_id INTEGER
        REFERENCES customer_addresses(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS delivery_address_snapshot JSONB;

CREATE INDEX IF NOT EXISTS ix_payment_attempts_delivery_address_id
    ON payment_attempts(delivery_address_id);
