const { Op } = require("sequelize");
const { sequelize, Category } = require("../models");
const CategoryErrors = require("../errors/category.errors");

const assertNameFree = async (name, exceptId = null, transaction) => {
  const where = { name, ...(exceptId && { id: { [Op.ne]: exceptId } }) };
  const taken = await Category.findOne({ where, paranoid: false, attributes: ["id"], transaction });
  if (taken) throw CategoryErrors.nameTaken();
};

const findCategory = async (id, { transaction, lock } = {}) => {
  const category = await Category.findByPk(id, {
    paranoid: false,
    transaction,
    ...(lock && { lock: transaction.LOCK.UPDATE }),
  });
  if (!category) throw CategoryErrors.notFound();
  return category;
};

const listCategories = async ({ search, trashed, withoutPagination, sort_by, order }, { limit, offset }) => {
  const where = {};
  if (search) where.name = { [Op.like]: `%${search}%` };
  if (trashed === "only") where.deleted_at = { [Op.ne]: null };

  const query = {
    where,
    paranoid: !trashed,
    order: [
      [sort_by, order],
      ["id", order],
    ],
  };

  if (withoutPagination) {
    const rows = await Category.findAll(query);
    return { rows, count: rows.length };
  }
  return Category.findAndCountAll({ ...query, limit, offset });
};

// `data` must already be validated with createCategorySchema.
const createCategory = (data) =>
  sequelize.transaction(async (transaction) => {
    await assertNameFree(data.name, null, transaction);
    return Category.create(data, { transaction });
  });

const updateCategory = (id, data) =>
  sequelize.transaction(async (transaction) => {
    const category = await findCategory(id, { transaction, lock: true });
    if (category.deleted_at) throw CategoryErrors.inactive();
    if (data.name !== category.name) await assertNameFree(data.name, category.id, transaction);
    return category.update(data, { transaction });
  });

// Soft delete: its products keep the category and still show its name; the product form stops offering it.
const deactivateCategory = (id) =>
  sequelize.transaction(async (transaction) => {
    const category = await findCategory(id, { transaction, lock: true });
    if (category.deleted_at) throw CategoryErrors.alreadyInactive();
    await category.destroy({ transaction });
    return category;
  });

const restoreCategory = (id) =>
  sequelize.transaction(async (transaction) => {
    const category = await findCategory(id, { transaction, lock: true });
    if (!category.deleted_at) throw CategoryErrors.alreadyActive();
    await category.restore({ transaction });
    return category;
  });

module.exports = {
  listCategories,
  findCategory,
  createCategory,
  updateCategory,
  deactivateCategory,
  restoreCategory,
};
