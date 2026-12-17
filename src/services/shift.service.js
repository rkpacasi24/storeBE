const { fn, col, Op } = require("sequelize");
const { sequelize, Shift, Sale, ShiftExpense, ShiftReconciliation, PaymentMethod } = require("../models");
const ShiftErrors = require("../errors/shift.errors");
const { ROLE_ADMIN } = require("../constants/roles");
const {
  SHIFT_STATUS_OPEN,
  SHIFT_STATUS_CLOSED,
  SALE_STATUS_VALID,
  SALE_STATUS_VOIDED,
  CARRIED_OVER_METHODS,
} = require("../constants/sales");
const { toCents, centsToStorage, centsToNumber, toAmount } = require("../utils/money.utils");
const { today, startOfDay } = require("../utils/date.utils");

// ── Access ──────────────────────────────────────────────────────────────────
// The register belongs to the store: there is one open shift at a time, and every
// role sells and adds expenses in it. Closed shifts (the history of closes) are for
// ADMIN only, and only ADMIN closes the open one.

const isAdmin = (user) => user.role === ROLE_ADMIN;

const canViewShift = (user, shift) => isAdmin(user) || shift.status === SHIFT_STATUS_OPEN;

// Where clause limited to what `user` may see.
const visibleShiftsWhere = (user, where = {}) => (isAdmin(user) ? where : { ...where, status: SHIFT_STATUS_OPEN });

const findVisibleShift = async (user, id) => {
  const shift = await Shift.findByPk(id);
  if (!shift) throw ShiftErrors.notFound();
  // 404 rather than 403 would hide that the shift exists, but the id is sequential
  // anyway; a clear 403 is more useful to the front.
  if (!canViewShift(user, shift)) throw ShiftErrors.forbidden();
  return shift;
};

const findOpenShift = (options = {}) => Shift.findOne({ where: { status: SHIFT_STATUS_OPEN }, ...options });

// ── Payment methods ─────────────────────────────────────────────────────────

const getActivePaymentMethods = (transaction) =>
  PaymentMethod.findAll({ where: { is_active: true }, order: [["code", "ASC"]], transaction });

const assertActiveMethods = (codes, activeMethods) => {
  const activeCodes = activeMethods.map((method) => method.code);
  const unknown = codes.filter((code) => !activeCodes.includes(code));
  if (unknown.length) throw ShiftErrors.unknownPaymentMethods(unknown);
};

// ── Totals ──────────────────────────────────────────────────────────────────

const sumByMethod = (rows) => Object.fromEntries(rows.map((row) => [row.payment_method_code, toCents(row.total)]));

/**
 * Money of the shift per payment method, in cents:
 * expected = initial + valid sales - expenses - refunds - purchases paid from the register.
 *
 * Sales voided while the shift was open are excluded (the money never stayed).
 * A sale voided after the close stays counted here and is refunded as an expense
 * of the shift that pays it back.
 */
// What an expense is: a refund of a voided sale, a purchase paid from the register or a common one.
const EXPENSE_KIND_SQL =
  "(CASE WHEN sale_void_id IS NOT NULL THEN 'refund' WHEN purchase_id IS NOT NULL THEN 'purchase' ELSE 'expense' END)";

const getShiftTotals = async (shift, transaction) => {
  const [sales, expenses, voided, activeMethods] = await Promise.all([
    Sale.findAll({
      attributes: ["payment_method_code", [fn("COALESCE", fn("SUM", col("total_amount")), 0), "total"]],
      where: {
        shift_id: shift.id,
        [Op.or]: [
          { status: SALE_STATUS_VALID },
          // Voided after this shift closed: it was valid when the drawer was counted.
          // Same rule as isVoidedOutsideShift (utils/sale.utils.js).
          sequelize.literal(
            "(`Sale`.`status` = 'VOIDED' AND EXISTS (SELECT 1 FROM sale_voids sv WHERE sv.sale_id = `Sale`.`id` AND sv.outside_shift))"
          ),
        ],
      },
      group: ["payment_method_code"],
      raw: true,
      transaction,
    }),
    ShiftExpense.findAll({
      attributes: [
        "payment_method_code",
        [sequelize.literal(EXPENSE_KIND_SQL), "kind"],
        [fn("COALESCE", fn("SUM", col("amount")), 0), "total"],
      ],
      where: { shift_id: shift.id },
      group: ["payment_method_code", sequelize.literal(EXPENSE_KIND_SQL)],
      raw: true,
      transaction,
    }),
    Sale.findOne({
      attributes: [
        [fn("COUNT", col("id")), "count"],
        [fn("COALESCE", fn("SUM", col("total_amount")), 0), "total"],
      ],
      where: { shift_id: shift.id, status: SALE_STATUS_VOIDED },
      raw: true,
      transaction,
    }),
    getActivePaymentMethods(transaction),
  ]);

  const salesByMethod = sumByMethod(sales);
  const expensesByMethod = sumByMethod(expenses.filter((row) => row.kind === "expense"));
  const refundsByMethod = sumByMethod(expenses.filter((row) => row.kind === "refund"));
  const purchasesByMethod = sumByMethod(expenses.filter((row) => row.kind === "purchase"));
  const initialByMethod = Object.fromEntries(
    shift.initial_balance.map((item) => [item.payment_method_code, toCents(item.amount)])
  );

  const codes = [
    ...new Set([
      ...Object.keys(initialByMethod),
      ...Object.keys(salesByMethod),
      ...Object.keys(expensesByMethod),
      ...Object.keys(refundsByMethod),
      ...Object.keys(purchasesByMethod),
    ]),
  ].sort();

  // A method no longer in use (CARD in old shifts) is left out unless it moved money.
  const activeCodes = activeMethods.map((method) => method.code);
  const methods = codes.map((code) => {
    const initial = initialByMethod[code] || 0;
    const salesTotal = salesByMethod[code] || 0;
    const expensesTotal = expensesByMethod[code] || 0;
    const refundsTotal = refundsByMethod[code] || 0;
    const purchasesTotal = purchasesByMethod[code] || 0;
    return {
      payment_method_code: code,
      initial,
      sales: salesTotal,
      expenses: expensesTotal,
      refunds: refundsTotal,
      purchases: purchasesTotal,
      expected: initial + salesTotal - expensesTotal - refundsTotal - purchasesTotal,
    };
  });
  const shown = methods.filter(
    (method) =>
      activeCodes.includes(method.payment_method_code) ||
      method.initial ||
      method.sales ||
      method.expenses ||
      method.refunds ||
      method.purchases
  );

  return { methods: shown, voided: { count: Number(voided?.count || 0), total: toCents(voided?.total) } };
};

// Same totals with every amount as a number, for the API.
const totalsToResponse = ({ methods, voided }) => {
  const sum = (key) => centsToNumber(methods.reduce((acc, method) => acc + method[key], 0));
  return {
    by_method: methods.map((method) => ({
      payment_method_code: method.payment_method_code,
      initial: centsToNumber(method.initial),
      sales: centsToNumber(method.sales),
      expenses: centsToNumber(method.expenses),
      refunds: centsToNumber(method.refunds),
      purchases: centsToNumber(method.purchases),
      expected: centsToNumber(method.expected),
    })),
    initial: sum("initial"),
    sales: sum("sales"),
    expenses: sum("expenses"),
    refunds: sum("refunds"),
    purchases: sum("purchases"),
    expected: sum("expected"),
    voided_sales: { count: voided.count, total: centsToNumber(voided.total) },
  };
};

// ── Today ───────────────────────────────────────────────────────────────────

/**
 * Valid sales made today in the whole store and by `user`, whatever shift they
 * went to: a shift may stay open for several days.
 */
const getTodaySales = async (user) => {
  const rows = await Sale.findAll({
    attributes: [
      "user_id",
      [fn("COUNT", col("id")), "count"],
      [fn("COALESCE", fn("SUM", col("total_amount")), 0), "total"],
    ],
    where: { status: SALE_STATUS_VALID, created_at: { [Op.gte]: startOfDay(today()) } },
    group: ["user_id"],
    raw: true,
  });
  const summary = (list) => ({
    count: list.reduce((acc, row) => acc + Number(row.count), 0),
    total: centsToNumber(list.reduce((acc, row) => acc + toCents(row.total), 0)),
  });
  return { sales: summary(rows), my_sales: summary(rows.filter((row) => row.user_id === user.id)) };
};

// ── Open / close ────────────────────────────────────────────────────────────

/**
 * What was counted at the last close in the methods whose money stays in the store
 * (CARRIED_OVER_METHODS), to open the next shift with it. Null when no shift was
 * ever closed with a count.
 */
const getLastCloseBalance = async () => {
  const last = await Shift.findOne({
    where: { status: SHIFT_STATUS_CLOSED },
    order: [
      ["end_datetime", "DESC"],
      ["id", "DESC"],
    ],
  });
  if (!last) return null;
  const activeCodes = (await getActivePaymentMethods()).map((method) => method.code);
  const reconciliations = await ShiftReconciliation.findAll({
    where: {
      shift_id: last.id,
      payment_method_code: activeCodes.filter((code) => CARRIED_OVER_METHODS.includes(code)),
    },
    order: [["payment_method_code", "ASC"]],
  });
  if (!reconciliations.length) return null;
  return reconciliations.map((item) => ({
    payment_method_code: item.payment_method_code,
    amount: toAmount(item.physical_reported_amount),
  }));
};

/**
 * Opens the store's shift, by any role, with an initial balance for every active
 * method (methods left out start at 0). Without `initial_balance` it opens with the
 * cash counted at the last close, and the other methods at 0. If a shift is already open, returns it: `created`
 * tells both cases apart.
 */
const openShift = async (user, { initial_balance }) => {
  const existing = await findOpenShift();
  if (existing) return { shift: existing, created: false };

  const [activeMethods, previous] = await Promise.all([getActivePaymentMethods(), getLastCloseBalance()]);
  if (initial_balance) {
    assertActiveMethods(
      initial_balance.map((item) => item.payment_method_code),
      activeMethods
    );
  }

  const source = initial_balance ?? previous ?? [];
  const provided = Object.fromEntries(source.map((item) => [item.payment_method_code, toCents(item.amount)]));
  const normalizedBalance = activeMethods.map((method) => ({
    payment_method_code: method.code,
    amount: centsToNumber(provided[method.code] || 0),
  }));

  try {
    const shift = await Shift.create({
      user_id: user.id,
      status: SHIFT_STATUS_OPEN,
      start_datetime: new Date(),
      initial_balance: normalizedBalance,
      previous_balance: previous,
    });
    return { shift, created: true };
  } catch (error) {
    // Two opens at the same time: uq_shifts_single_open lets one through.
    if (error.name === "SequelizeUniqueConstraintError") {
      return { shift: await findOpenShift(), created: false };
    }
    throw error;
  }
};

/**
 * Closes the open shift `id`, by ADMIN only: every active payment method must be
 * counted, and each one gets a reconciliation (counted vs. expected).
 */
const closeShift = async (user, id, { report, closing_notes }) =>
  sequelize.transaction(async (transaction) => {
    if (!isAdmin(user)) throw ShiftErrors.closeAdminOnly();
    // FOR UPDATE: a sale or expense being written waits, so the totals below are final.
    const shift = await Shift.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!shift) throw ShiftErrors.notFound();
    if (shift.status !== SHIFT_STATUS_OPEN) throw ShiftErrors.notOpen();

    const activeMethods = await getActivePaymentMethods(transaction);
    const reportedCodes = report.map((item) => item.payment_method_code);
    const missing = activeMethods.map((method) => method.code).filter((code) => !reportedCodes.includes(code));
    if (missing.length) throw ShiftErrors.missingPaymentMethods(missing);

    const totals = await getShiftTotals(shift, transaction);
    const expectedByMethod = Object.fromEntries(
      totals.methods.map((method) => [method.payment_method_code, method.expected])
    );

    // Methods that were deactivated during the shift may still hold money: they are
    // reconciled against 0 counted when the report leaves them out.
    const reportByCode = Object.fromEntries(report.map((item) => [item.payment_method_code, item]));
    const codes = [...new Set([...reportedCodes, ...Object.keys(expectedByMethod)])].sort();

    let totalDiscrepancy = 0;
    const reconciliations = [];
    for (const code of codes) {
      const item = reportByCode[code];
      const system = expectedByMethod[code] || 0;
      const physical = toCents(item?.physical_amount);
      const discrepancy = physical - system;
      totalDiscrepancy += Math.abs(discrepancy);
      reconciliations.push(
        await ShiftReconciliation.create(
          {
            shift_id: shift.id,
            payment_method_code: code,
            system_calculated_amount: centsToStorage(system),
            physical_reported_amount: centsToStorage(physical),
            discrepancy: centsToStorage(discrepancy),
            adjustment_reason: item?.adjustment_reason || null,
          },
          { transaction }
        )
      );
    }

    await shift.update(
      {
        status: SHIFT_STATUS_CLOSED,
        end_datetime: new Date(),
        closed_by: user.id,
        total_discrepancy: centsToStorage(totalDiscrepancy),
        closing_notes: closing_notes || null,
      },
      { transaction }
    );

    return { shift, reconciliations, totals };
  });

module.exports = {
  isAdmin,
  canViewShift,
  visibleShiftsWhere,
  findVisibleShift,
  findOpenShift,
  getActivePaymentMethods,
  assertActiveMethods,
  getShiftTotals,
  totalsToResponse,
  getTodaySales,
  getLastCloseBalance,
  openShift,
  closeShift,
};
