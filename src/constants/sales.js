const SHIFT_STATUS_OPEN = "OPEN";
const SHIFT_STATUS_CLOSED = "CLOSED";
const SHIFT_STATUSES = [SHIFT_STATUS_OPEN, SHIFT_STATUS_CLOSED];

const SALE_STATUS_VALID = "VALID";
const SALE_STATUS_VOIDED = "VOIDED";
const SALE_STATUSES = [SALE_STATUS_VALID, SALE_STATUS_VOIDED];

// Money that stays in the store from one close to the next shift. QR goes to the
// bank account with each sale, so every shift starts it at 0.
const CARRIED_OVER_METHODS = ["CASH"];

// How a purchase is paid: outside the register, or from one of its methods (the
// drawer's cash or the store's QR account), which then makes the expense.
const PURCHASE_PAID_OUTSIDE = "OUTSIDE";
const REGISTER_PAYMENT_METHODS = ["CASH", "QR"];

module.exports = {
  SHIFT_STATUS_OPEN,
  SHIFT_STATUS_CLOSED,
  SHIFT_STATUSES,
  SALE_STATUS_VALID,
  SALE_STATUS_VOIDED,
  SALE_STATUSES,
  CARRIED_OVER_METHODS,
  PURCHASE_PAID_OUTSIDE,
  REGISTER_PAYMENT_METHODS,
};
