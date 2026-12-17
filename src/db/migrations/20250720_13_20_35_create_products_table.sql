CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150),
    base_price DECIMAL(10, 2),
    price DECIMAL(10, 2),
    stock INT NOT NULL DEFAULT 0,
    min_stock INT NULL,
    category_id INT,
    company_id INT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    deleted_at TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (company_id) REFERENCES companies(id)
);
