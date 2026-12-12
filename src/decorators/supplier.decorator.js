const supplierDecorator = (supplier) => ({
  id: supplier.id,
  name: supplier.name,
  phone: supplier.phone ?? null,
  deleted_at: supplier.deleted_at ?? null,
});

module.exports = supplierDecorator;
