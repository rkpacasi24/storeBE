CREATE TABLE IF NOT EXISTS shifts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    status ENUM('OPEN', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    start_datetime DATETIME(3) NOT NULL,
    end_datetime DATETIME(3) NULL,
    closed_by INT NULL,
    -- [{ payment_method_code, amount }] for every active method when the shift opened.
    initial_balance JSON NOT NULL,
    previous_balance JSON NULL,
    -- Sum of the absolute discrepancies of the closing reconciliation.
    total_discrepancy DECIMAL(10, 2) NOT NULL DEFAULT 0,
    closing_notes VARCHAR(500) NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    open_marker TINYINT AS (IF(status = 'OPEN', 1, NULL)) PERSISTENT,
    UNIQUE KEY uq_shifts_single_open (open_marker),
    KEY idx_shifts_user_status (user_id, status),
    KEY idx_shifts_start (start_datetime),
    CONSTRAINT fk_shifts_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_shifts_closed_by FOREIGN KEY (closed_by) REFERENCES users(id)
);
