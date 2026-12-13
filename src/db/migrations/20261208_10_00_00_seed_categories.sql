-- categories.name has no unique index, so NOT EXISTS is what prevents duplicates.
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
