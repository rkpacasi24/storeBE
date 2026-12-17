const { toAmount, toCents, centsToNumber } = require("../utils/money.utils");

const balanceDecorator = (balance) =>
  balance.map((item) => ({ payment_method_code: item.payment_method_code, amount: toAmount(item.amount) }));

// Initial balance minus what was counted at the last close, per method; null without a previous close.
const openingDifference = (shift) => {
  if (!shift.previous_balance) return null;
  const previous = Object.fromEntries(
    shift.previous_balance.map((item) => [item.payment_method_code, toCents(item.amount)])
  );
  const diffs = shift.initial_balance.map((item) => ({
    payment_method_code: item.payment_method_code,
    amount: centsToNumber(toCents(item.amount) - (previous[item.payment_method_code] || 0)),
  }));
  return { by_method: diffs, total: centsToNumber(diffs.reduce((acc, item) => acc + toCents(item.amount), 0)) };
};

const reconciliationDecorator = (reconciliation) => ({
  payment_method_code: reconciliation.payment_method_code,
  system_calculated_amount: toAmount(reconciliation.system_calculated_amount),
  physical_reported_amount: toAmount(reconciliation.physical_reported_amount),
  discrepancy: toAmount(reconciliation.discrepancy),
  adjustment_reason: reconciliation.adjustment_reason,
});

/**
 * @param {object} shift
 * @param {object} [extra]
 * @param {object} [extra.totals]          output of totalsToResponse
 * @param {object[]} [extra.reconciliations]
 * @param {number} [extra.totalSales]      for lists, from a subquery
 * @param {object} [extra.today]           output of getTodaySales
 * @param {object} [extra.profit]          output of shiftProfit, for ADMIN
 */
const shiftDecorator = (shift, { totals, reconciliations, totalSales, today, profit } = {}) => {
  const decorated = {
    id: shift.id,
    status: shift.status,
    start_datetime: shift.start_datetime,
    end_datetime: shift.end_datetime ?? null,
    initial_balance: balanceDecorator(shift.initial_balance),
    previous_balance: shift.previous_balance ? balanceDecorator(shift.previous_balance) : null,
    opening_difference: openingDifference(shift),
    total_discrepancy: toAmount(shift.total_discrepancy),
    has_discrepancy: toAmount(shift.total_discrepancy) !== 0,
    closing_notes: shift.closing_notes ?? null,
  };

  if (shift.user) decorated.user = { id: shift.user.id, name: shift.user.name };
  if (shift.closedBy !== undefined)
    decorated.closed_by = shift.closedBy ? { id: shift.closedBy.id, name: shift.closedBy.name } : null;
  if (today) decorated.today = today;
  if (profit) decorated.profit = profit;
  if (totalSales !== undefined) decorated.total_sales = toAmount(totalSales);
  if (totals) decorated.totals = totals;
  if (reconciliations) decorated.reconciliations = reconciliations.map(reconciliationDecorator);

  return decorated;
};

module.exports = shiftDecorator;
