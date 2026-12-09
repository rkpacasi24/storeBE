const companyDecorator = (company) => ({
  id: company.id,
  name: company.name,
  deleted_at: company.deleted_at ?? null,
});

module.exports = companyDecorator;
