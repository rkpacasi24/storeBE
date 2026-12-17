const { sequelize, Shift, ShiftExpense, SaleVoid, User } = require("../models");
const ShiftService = require("../services/shift.service");
const { loadRefund } = require("../services/sale.service");
const ShiftErrors = require("../errors/shift.errors");
const SaleErrors = require("../errors/sale.errors");
const shiftExpenseDecorator = require("../decorators/shiftExpense.decorator");
const { sendError } = require("../utils/response.utils");
const { parsePagination, paginated } = require("../utils/pagination.utils");
const { SHIFT_STATUS_OPEN } = require("../constants/sales");
const { toCents, centsToNumber, centsToStorage } = require("../utils/money.utils");

const expenseIncludes = () => [
  { model: SaleVoid, as: "saleVoid" },
  { model: User, as: "user", attributes: ["id", "name"], paranoid: false },
];

// The store's open shift `id`, locked against a concurrent close.
const lockOpenShift = async (id, transaction) => {
  const shift = await Shift.findByPk(id, { transaction, lock: transaction.LOCK.SHARE });
  if (!shift) throw ShiftErrors.notFound();
  if (shift.status !== SHIFT_STATUS_OPEN) throw ShiftErrors.notOpen();
  return shift;
};

exports.store = async (req, res) => {
  try {
    const value = req.body;
    const expense = await sequelize.transaction(async (transaction) => {
      const shift = await lockOpenShift(Number(req.params.id), transaction);

      const activeMethods = await ShiftService.getActivePaymentMethods(transaction);
      ShiftService.assertActiveMethods([value.payment_method_code], activeMethods);

      const refund = value.sale_void_id
        ? await loadRefund({ saleVoidId: value.sale_void_id, amount: value.amount, transaction })
        : null;

      return ShiftExpense.create(
        {
          shift_id: shift.id,
          user_id: req.user.id,
          payment_method_code: value.payment_method_code,
          amount: centsToStorage(toCents(value.amount)),
          description: refund ? refund.description : value.description,
          sale_void_id: refund ? refund.saleVoid.id : null,
        },
        { transaction }
      );
    });

    const full = await ShiftExpense.findByPk(expense.id, { include: expenseIncludes() });
    return res.status(201).json({ data: shiftExpenseDecorator(full) });
  } catch (error) {
    // uq_shift_expenses_sale_void: the same void refunded twice at once.
    if (error?.name === "SequelizeUniqueConstraintError") {
      return sendError(res, SaleErrors.alreadyRefunded());
    }
    return sendError(res, error, "Error creating the expense", "SHIFT_EXPENSE_CREATE_FAILED");
  }
};

exports.index = async (req, res) => {
  try {
    const shift = await ShiftService.findVisibleShift(req.user, Number(req.params.id));
    const { page, limit, offset } = parsePagination(req.query, 20);
    const where = { shift_id: shift.id };

    const [{ count, rows }, all] = await Promise.all([
      ShiftExpense.findAndCountAll({
        where,
        include: expenseIncludes(),
        order: [
          ["created_at", "DESC"],
          ["id", "DESC"],
        ],
        limit,
        offset,
      }),
      ShiftExpense.findAll({ where, attributes: ["amount", "sale_void_id", "purchase_id"], raw: true }),
    ]);

    const sum = (list) => list.reduce((acc, row) => acc + toCents(row.amount), 0);
    const expenses = sum(all.filter((row) => row.sale_void_id === null && row.purchase_id === null));
    const refunds = sum(all.filter((row) => row.sale_void_id !== null));
    const purchases = sum(all.filter((row) => row.purchase_id !== null));

    const body = paginated({ data: rows.map(shiftExpenseDecorator), total: count, page, limit });
    body.totals = {
      expenses: centsToNumber(expenses),
      refunds: centsToNumber(refunds),
      purchases: centsToNumber(purchases),
      total: centsToNumber(expenses + refunds + purchases),
    };
    return res.status(200).json(body);
  } catch (error) {
    return sendError(res, error, "Error fetching the expenses", "SHIFT_EXPENSE_INDEX_FAILED");
  }
};

exports.destroy = async (req, res) => {
  try {
    const expense = await sequelize.transaction(async (transaction) => {
      const shift = await lockOpenShift(Number(req.params.id), transaction);
      const found = await ShiftExpense.findOne({
        where: { id: Number(req.params.expenseId), shift_id: shift.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!found) throw ShiftErrors.expenseNotFound();
      if (found.purchase_id !== null) throw ShiftErrors.purchaseExpense();
      if (!ShiftService.isAdmin(req.user) && found.user_id !== req.user.id) throw ShiftErrors.expenseOfOtherUser();
      await found.destroy({ transaction });
      return found;
    });
    return res.status(200).json({ data: shiftExpenseDecorator(expense) });
  } catch (error) {
    return sendError(res, error, "Error deleting the expense", "SHIFT_EXPENSE_DELETE_FAILED");
  }
};
