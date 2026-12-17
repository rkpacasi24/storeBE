-- Purchase price of the product at the moment of the sale, for the profit. NULL when
-- the product had none, and for every sale made before this column existed.
ALTER TABLE sale_items ADD COLUMN unit_cost DECIMAL(10, 2) NULL AFTER unit_price;
