-- A purchase paid from the register says with which of its methods: cash from the
-- drawer or the store's QR account. NULL means it was paid outside the register.
ALTER TABLE purchases
    ADD COLUMN register_payment_method_code VARCHAR(10) NULL AFTER total_amount,
    ADD CONSTRAINT fk_purchases_register_payment_method FOREIGN KEY (register_payment_method_code) REFERENCES payment_methods(code);
