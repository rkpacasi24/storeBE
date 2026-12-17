-- Who registered the expense: the register is shared, so the shift no longer says it.
ALTER TABLE shift_expenses
    ADD COLUMN user_id INT NULL AFTER shift_id,
    ADD CONSTRAINT fk_shift_expenses_user FOREIGN KEY (user_id) REFERENCES users(id);
