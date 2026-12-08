-- Starting categories of the store. One statement, so it runs without multipleStatements.
-- NOT EXISTS skips a name that is already there (active or not): the collation ignores case and accents.
INSERT INTO categories (name, created_at, updated_at)
SELECT seed.name, NOW(), NOW()
FROM (
    SELECT 'Lácteos' AS name
    UNION ALL SELECT 'Jugos y bebidas'
    UNION ALL SELECT 'Panadería'
    UNION ALL SELECT 'Galletas y snacks'
    UNION ALL SELECT 'Sopas instantáneas'
    UNION ALL SELECT 'Abarrotes'
    UNION ALL SELECT 'Limpieza'
    UNION ALL SELECT 'Papel e higiene'
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.name = seed.name);
