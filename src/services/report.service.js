const { QueryTypes } = require("sequelize");
const { sequelize } = require("../models");
const { toCents, centsToNumber } = require("../utils/money.utils");
const { storeDay, startOfDay, endOfDay } = require("../utils/date.utils");

/**
 * Sales and profit of the store.
 *
 * - sales: what was sold (valid sales only: voided ones never count).
 * - cost: purchase price of what was sold (sale_items.unit_cost, kept at the sale).
 * - profit: sales - cost, only over products that had a purchase price; the others
 *   count in sales and in without_cost, never in profit.
 * - expenses: common expenses of the register. Refunds of voided sales are not
 *   expenses here, and purchases to suppliers (paid from the register or not) do
 *   not lower the profit: their cost is already in what was sold.
 * - net_profit: profit - expenses.
 */

const SALE_LINES_SQL = `
  SELECT s.id AS sale_id, s.user_id, u.name AS user_name, s.created_at,
         si.quantity, si.subtotal, si.unit_cost
  FROM sale_items si
  JOIN sales s ON s.id = si.sale_id
  LEFT JOIN users u ON u.id = s.user_id
  WHERE s.status = 'VALID' AND s.deleted_at IS NULL AND `;

const EXPENSES_SQL = `
  SELECT amount, created_at
  FROM shift_expenses
  WHERE sale_void_id IS NULL AND purchase_id IS NULL AND `;

const emptyTotals = () => ({ sales: 0, cost: 0, profit: 0, saleIds: new Set(), withoutCost: { lines: 0, sales: 0 } });

const addLine = (totals, line) => {
  const subtotal = toCents(line.subtotal);
  totals.sales += subtotal;
  totals.saleIds.add(line.sale_id);
  if (line.unit_cost === null) {
    totals.withoutCost.lines += 1;
    totals.withoutCost.sales += subtotal;
    return;
  }
  const cost = toCents(line.unit_cost) * line.quantity;
  totals.cost += cost;
  totals.profit += subtotal - cost;
};

const totalsToResponse = (totals) => ({
  sales: centsToNumber(totals.sales),
  sales_count: totals.saleIds.size,
  cost: centsToNumber(totals.cost),
  profit: centsToNumber(totals.profit),
  // Products sold without a purchase price: in sales, not in profit.
  without_cost: { items: totals.withoutCost.lines, sales: centsToNumber(totals.withoutCost.sales) },
});

const summarize = (lines, expenses) => {
  const store = emptyTotals();
  const sellers = new Map();
  for (const line of lines) {
    addLine(store, line);
    if (!sellers.has(line.user_id)) sellers.set(line.user_id, { name: line.user_name, totals: emptyTotals() });
    addLine(sellers.get(line.user_id).totals, line);
  }
  const expensesTotal = expenses.reduce((acc, expense) => acc + toCents(expense.amount), 0);

  return {
    ...totalsToResponse(store),
    expenses: centsToNumber(expensesTotal),
    net_profit: centsToNumber(store.profit - expensesTotal),
    by_seller: [...sellers.entries()]
      .map(([id, seller]) => ({ user: { id, name: seller.name }, ...totalsToResponse(seller.totals) }))
      .sort((a, b) => b.sales - a.sales),
  };
};

const query = (sql, replacements) => sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

/** Sales and profit of the shift `shiftId`, whatever day each sale was made. */
const shiftProfit = async (shiftId) => {
  const [lines, expenses] = await Promise.all([
    query(`${SALE_LINES_SQL} s.shift_id = ?`, [shiftId]),
    query(`${EXPENSES_SQL} shift_id = ?`, [shiftId]),
  ]);
  return summarize(lines, expenses);
};

/**
 * The same figures for every day from `from` to `to` (YYYY-MM-DD, the store's days),
 * by the date of each sale and expense, open register or not. Days without movement
 * come at 0, so the list has no gaps.
 */
const dailyProfit = async (from, to) => {
  const range = [startOfDay(from), endOfDay(to)];
  const [lines, expenses] = await Promise.all([
    query(`${SALE_LINES_SQL} s.created_at >= ? AND s.created_at < ?`, range),
    query(`${EXPENSES_SQL} created_at >= ? AND created_at < ?`, range),
  ]);

  const byDay = (rows) => {
    const map = new Map();
    for (const row of rows) {
      const day = storeDay(row.created_at);
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(row);
    }
    return map;
  };
  const linesByDay = byDay(lines);
  const expensesByDay = byDay(expenses);

  const days = [];
  for (let day = from; day <= to; day = storeDay(endOfDay(day))) {
    days.push({ date: day, ...summarize(linesByDay.get(day) ?? [], expensesByDay.get(day) ?? []) });
  }
  return { from, to, total: summarize(lines, expenses), days };
};

module.exports = { shiftProfit, dailyProfit };
