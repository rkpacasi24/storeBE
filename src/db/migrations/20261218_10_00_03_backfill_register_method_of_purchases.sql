-- Until now a purchase could only be paid from the register in cash.
UPDATE purchases SET register_payment_method_code = 'CASH' WHERE paid_from_register;
