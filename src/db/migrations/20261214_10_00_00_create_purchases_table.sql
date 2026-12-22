CREATE TABLE IF NOT EXISTS purchases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    supplier_id INT NOT NULL,
    user_id INT NOT NULL,
    purchase_date DATE NOT NULL,
    note VARCHAR(255) NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    -- Method of the register it was paid with (cash of the drawer or the store's QR
    -- account), which made an expense of that shift. NULL: paid outside the register.
    register_payment_method_code VARCHAR(10) NULL,
    status ENUM('VALID', 'VOIDED') NOT NULL DEFAULT 'VALID',
    reason_voided VARCHAR(255) NULL,
    voided_by INT NULL,
    voided_at DATETIME NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    KEY idx_purchases_date (purchase_date),
    CONSTRAINT fk_purchases_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
    CONSTRAINT fk_purchases_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_purchases_voided_by FOREIGN KEY (voided_by) REFERENCES users(id),
    CONSTRAINT fk_purchases_register_payment_method FOREIGN KEY (register_payment_method_code) REFERENCES payment_methods(code)
);
