const { toAmount } = require("../utils/money.utils");

const person = (user) => (user ? { id: user.id, name: user.name } : null);

const itemDecorator = (item) => ({
  id: item.id,
  product: item.product ? { id: item.product.id, name: item.product.name } : { id: item.product_id, name: null },
  quantity: item.quantity,
  total: toAmount(item.total),
  unit_cost: toAmount(item.unit_cost),
  expiry_date: item.expiry_date ?? null,
});

const purchaseDecorator = (purchase) => ({
  id: purchase.id,
  purchase_date: purchase.purchase_date,
  supplier: purchase.supplier
    ? { id: purchase.supplier.id, name: purchase.supplier.name, phone: purchase.supplier.phone ?? null }
    : null,
  note: purchase.note ?? null,
  total_amount: toAmount(purchase.total_amount),
  // OUTSIDE, or the register method it was paid with (CASH, QR).
  paid_with: purchase.register_payment_method_code ?? "OUTSIDE",
  ...(purchase.registerExpense !== undefined && {
    register_expense: purchase.registerExpense
      ? { id: purchase.registerExpense.id, shift_id: purchase.registerExpense.shift_id }
      : null,
  }),
  status: purchase.status,
  items_count: purchase.items ? purchase.items.length : Number(purchase.get("items_count") ?? 0),
  ...(purchase.items && { items: purchase.items.map(itemDecorator) }),
  registered_by: person(purchase.user),
  created_at: purchase.created_at,
  reason_voided: purchase.reason_voided ?? null,
  voided_at: purchase.voided_at ?? null,
  voided_by: person(purchase.voidedBy),
});

module.exports = purchaseDecorator;
