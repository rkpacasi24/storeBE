const { toAmount } = require("../utils/money.utils");

const shiftExpenseDecorator = (expense) => ({
  id: expense.id,
  shift_id: expense.shift_id,
  payment_method_code: expense.payment_method_code,
  amount: toAmount(expense.amount),
  description: expense.description,
  is_refund: expense.sale_void_id !== null,
  // Made by a purchase paid from the register: it goes away by voiding the purchase.
  purchase_id: expense.purchase_id ?? null,
  sale_void_id: expense.sale_void_id,
  sale_id: expense.saleVoid?.sale_id ?? null,
  user: expense.user ? { id: expense.user.id, name: expense.user.name } : null,
  created_at: expense.created_at,
});

module.exports = shiftExpenseDecorator;
