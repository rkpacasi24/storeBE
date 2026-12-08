const categoryDecorator = (category) => ({
  id: category.id,
  name: category.name,
  deleted_at: category.deleted_at ?? null,
});

module.exports = categoryDecorator;
