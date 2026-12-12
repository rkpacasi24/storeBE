const toNumber = (value) => (value === null || value === undefined ? null : Number(value));

// Shape the front expects for a product (sale screen and admin list).
// Soft delete is the only state: deleted_at is null while the product is active.
const productDecorator = (product) => ({
  id: product.id,
  name: product.name,
  base_price: toNumber(product.base_price),
  price: toNumber(product.price),
  stock: product.stock,
  min_stock: product.min_stock ?? null,
  category_id: product.category_id,
  // Only when the query included it.
  ...(product.Category !== undefined && {
    category: product.Category ? { id: product.Category.id, name: product.Category.name } : null,
  }),
  company_id: product.company_id,
  ...(product.Company !== undefined && {
    company: product.Company ? { id: product.Company.id, name: product.Company.name } : null,
  }),
  deleted_at: product.deleted_at ?? null,
});

module.exports = productDecorator;
