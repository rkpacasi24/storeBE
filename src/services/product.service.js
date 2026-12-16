const { Op } = require("sequelize");
const { sequelize, Product, Category, Company } = require("../models");
const ProductErrors = require("../errors/product.errors");

// paranoid: false — a product whose category or company was deactivated still shows its name.
const withCategory = { model: Category, attributes: ["id", "name"], paranoid: false };
const withCompany = { model: Company, attributes: ["id", "name"], paranoid: false };

// Inactive products count too: reactivating one must never leave two with the same name.
const assertNameFree = async (name, exceptId = null, transaction) => {
  const where = { name, ...(exceptId && { id: { [Op.ne]: exceptId } }) };
  const taken = await Product.findOne({ where, paranoid: false, attributes: ["id"], transaction });
  if (taken) throw ProductErrors.nameTaken();
};

// Only active rows count: a deactivated category or company cannot be assigned.
const assertExists = async (Model, id, notFound, transaction) => {
  if (id === null || id === undefined) return;
  const row = await Model.findByPk(id, { attributes: ["id"], transaction });
  if (!row) throw notFound();
};

const assertRelationsExist = async (data, product, transaction) => {
  const changed = (field) => data[field] !== undefined && data[field] !== product?.[field];
  if (changed("category_id")) {
    await assertExists(Category, data.category_id, ProductErrors.categoryNotFound, transaction);
  }
  if (changed("company_id")) {
    await assertExists(Company, data.company_id, ProductErrors.companyNotFound, transaction);
  }
};

const findProduct = async (id, { transaction, lock } = {}) => {
  const product = await Product.findByPk(id, {
    paranoid: false,
    transaction,
    ...(lock && { lock: transaction.LOCK.UPDATE }),
  });
  if (!product) throw ProductErrors.notFound();
  return product;
};

const loadProduct = (id, transaction) =>
  Product.findByPk(id, { paranoid: false, include: [withCategory, withCompany], transaction });

const listProducts = async (
  { search, category_id, company_id, low_stock, trashed, withoutPagination, sort_by, order },
  { limit, offset }
) => {
  const where = {};
  if (search) where.name = { [Op.like]: `%${search}%` };
  if (category_id) where.category_id = category_id;
  if (company_id) where.company_id = company_id;
  // Products without a minimum never count as running low.
  if (low_stock)
    where[Op.and] = [sequelize.where(sequelize.col("Product.stock"), Op.lte, sequelize.col("Product.min_stock"))];
  if (trashed === "only") where.deleted_at = { [Op.ne]: null };

  const query = {
    where,
    include: [withCategory, withCompany],
    paranoid: !trashed,
    order: [
      [sort_by, order],
      ["id", order],
    ],
  };

  if (withoutPagination) {
    const rows = await Product.findAll(query);
    return { rows, count: rows.length };
  }
  return Product.findAndCountAll({ ...query, limit, offset });
};

// `data` must already be validated with createProductSchema.
const createProduct = (data) =>
  sequelize.transaction(async (transaction) => {
    await assertNameFree(data.name, null, transaction);
    await assertRelationsExist(data, null, transaction);
    const product = await Product.create(data, { transaction });
    return loadProduct(product.id, transaction);
  });

const updateProduct = (id, data) =>
  sequelize.transaction(async (transaction) => {
    const product = await findProduct(id, { transaction, lock: true });
    if (product.deleted_at) throw ProductErrors.inactive();

    if (data.name !== undefined && data.name !== product.name) {
      await assertNameFree(data.name, product.id, transaction);
    }
    await assertRelationsExist(data, product, transaction);

    await product.update(data, { transaction });
    return loadProduct(product.id, transaction);
  });

// Soft delete: past sales keep pointing at the product, and the sale screen stops offering it.
const deactivateProduct = (id) =>
  sequelize.transaction(async (transaction) => {
    const product = await findProduct(id, { transaction, lock: true });
    if (product.deleted_at) throw ProductErrors.alreadyInactive();
    await product.destroy({ transaction });
    return loadProduct(product.id, transaction);
  });

const restoreProduct = (id) =>
  sequelize.transaction(async (transaction) => {
    const product = await findProduct(id, { transaction, lock: true });
    if (!product.deleted_at) throw ProductErrors.alreadyActive();
    await product.restore({ transaction });
    return loadProduct(product.id, transaction);
  });

const showProduct = async (id) => {
  const product = await loadProduct(id);
  if (!product) throw ProductErrors.notFound();
  return product;
};

module.exports = { listProducts, showProduct, createProduct, updateProduct, deactivateProduct, restoreProduct };
