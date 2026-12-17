-- The expense a purchase paid from the register made, like sale_void_id for refunds:
-- at most one per purchase.
ALTER TABLE shift_expenses
    ADD COLUMN purchase_id INT NULL AFTER sale_void_id,
    ADD UNIQUE KEY uq_shift_expenses_purchase (purchase_id),
    ADD CONSTRAINT fk_shift_expenses_purchase FOREIGN KEY (purchase_id) REFERENCES purchases(id);
