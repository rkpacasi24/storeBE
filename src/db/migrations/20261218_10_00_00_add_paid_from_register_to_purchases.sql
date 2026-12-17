-- Paid with cash from the store's register (a shift expense was made for it) or
-- outside of it. Purchases made before this column were all outside the register.
ALTER TABLE purchases ADD COLUMN paid_from_register BOOLEAN NOT NULL DEFAULT FALSE AFTER total_amount;
