const { Op } = require("sequelize");
const { sequelize, Supplier } = require("../models");
const SupplierErrors = require("../errors/supplier.errors");

// Inactive suppliers count too, so reactivating one never leaves two with the same name.
const assertNameFree = async (name, exceptId = null, transaction) => {
  const where = { name, ...(exceptId && { id: { [Op.ne]: exceptId } }) };
  const taken = await Supplier.findOne({ where, paranoid: false, attributes: ["id"], transaction });
  if (taken) throw SupplierErrors.nameTaken();
};

// An empty phone is stored as null, so clearing the field removes it.
const withNullPhone = (data) => (data.phone === "" ? { ...data, phone: null } : data);

const findSupplier = async (id, { transaction, lock } = {}) => {
  const supplier = await Supplier.findByPk(id, {
    paranoid: false,
    transaction,
    ...(lock && { lock: transaction.LOCK.UPDATE }),
  });
  if (!supplier) throw SupplierErrors.notFound();
  return supplier;
};

const listSuppliers = async ({ search, trashed, withoutPagination, sort_by, order }, { limit, offset }) => {
  const where = {};
  if (search) where[Op.or] = [{ name: { [Op.like]: `%${search}%` } }, { phone: { [Op.like]: `%${search}%` } }];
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
    const rows = await Supplier.findAll(query);
    return { rows, count: rows.length };
  }
  return Supplier.findAndCountAll({ ...query, limit, offset });
};

const createSupplier = (data) =>
  sequelize.transaction(async (transaction) => {
    await assertNameFree(data.name, null, transaction);
    return Supplier.create(withNullPhone(data), { transaction });
  });

const updateSupplier = (id, data) =>
  sequelize.transaction(async (transaction) => {
    const supplier = await findSupplier(id, { transaction, lock: true });
    if (supplier.deleted_at) throw SupplierErrors.inactive();
    if (data.name !== undefined && data.name !== supplier.name) {
      await assertNameFree(data.name, supplier.id, transaction);
    }
    return supplier.update(withNullPhone(data), { transaction });
  });

const deactivateSupplier = (id) =>
  sequelize.transaction(async (transaction) => {
    const supplier = await findSupplier(id, { transaction, lock: true });
    if (supplier.deleted_at) throw SupplierErrors.alreadyInactive();
    await supplier.destroy({ transaction });
    return supplier;
  });

const restoreSupplier = (id) =>
  sequelize.transaction(async (transaction) => {
    const supplier = await findSupplier(id, { transaction, lock: true });
    if (!supplier.deleted_at) throw SupplierErrors.alreadyActive();
    await supplier.restore({ transaction });
    return supplier;
  });

module.exports = { listSuppliers, findSupplier, createSupplier, updateSupplier, deactivateSupplier, restoreSupplier };
