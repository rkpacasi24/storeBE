CREATE TABLE IF NOT EXISTS shift_expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shift_id INT NOT NULL,
    -- Who registered it: the register is shared by the whole store.
    user_id INT NULL,
    payment_method_code VARCHAR(10) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    description VARCHAR(255) NOT NULL,
    -- Set when the expense refunds a sale voided after its shift closed.
    -- Unique: a void is refunded at most once.
    sale_void_id INT NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    UNIQUE KEY uq_shift_expenses_sale_void (sale_void_id),
    KEY idx_shift_expenses_shift (shift_id),
    CONSTRAINT fk_shift_expenses_shift FOREIGN KEY (shift_id) REFERENCES shifts(id),
    CONSTRAINT fk_shift_expenses_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_shift_expenses_payment_method FOREIGN KEY (payment_method_code) REFERENCES payment_methods(code),
    CONSTRAINT fk_shift_expenses_sale_void FOREIGN KEY (sale_void_id) REFERENCES sale_voids(id)
);
