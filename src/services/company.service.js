const { Op } = require("sequelize");
const { sequelize, Company } = require("../models");
const CompanyErrors = require("../errors/company.errors");

// Inactive companies count too, so reactivating one never leaves two with the same name.
const assertNameFree = async (name, exceptId = null, transaction) => {
  const where = { name, ...(exceptId && { id: { [Op.ne]: exceptId } }) };
  const taken = await Company.findOne({ where, paranoid: false, attributes: ["id"], transaction });
  if (taken) throw CompanyErrors.nameTaken();
};

const findCompany = async (id, { transaction, lock } = {}) => {
  const company = await Company.findByPk(id, {
    paranoid: false,
    transaction,
    ...(lock && { lock: transaction.LOCK.UPDATE }),
  });
  if (!company) throw CompanyErrors.notFound();
  return company;
};

const listCompanies = async ({ search, trashed, withoutPagination, sort_by, order }, { limit, offset }) => {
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
    const rows = await Company.findAll(query);
    return { rows, count: rows.length };
  }
  return Company.findAndCountAll({ ...query, limit, offset });
};

const createCompany = (data) =>
  sequelize.transaction(async (transaction) => {
    await assertNameFree(data.name, null, transaction);
    return Company.create(data, { transaction });
  });

const updateCompany = (id, data) =>
  sequelize.transaction(async (transaction) => {
    const company = await findCompany(id, { transaction, lock: true });
    if (company.deleted_at) throw CompanyErrors.inactive();
    if (data.name !== company.name) await assertNameFree(data.name, company.id, transaction);
    return company.update(data, { transaction });
  });

const deactivateCompany = (id) =>
  sequelize.transaction(async (transaction) => {
    const company = await findCompany(id, { transaction, lock: true });
    if (company.deleted_at) throw CompanyErrors.alreadyInactive();
    await company.destroy({ transaction });
    return company;
  });

const restoreCompany = (id) =>
  sequelize.transaction(async (transaction) => {
    const company = await findCompany(id, { transaction, lock: true });
    if (!company.deleted_at) throw CompanyErrors.alreadyActive();
    await company.restore({ transaction });
    return company;
  });

module.exports = { listCompanies, findCompany, createCompany, updateCompany, deactivateCompany, restoreCompany };
