const SHIFT_STATUS_OPEN = "OPEN";
const SHIFT_STATUS_CLOSED = "CLOSED";
const SHIFT_STATUSES = [SHIFT_STATUS_OPEN, SHIFT_STATUS_CLOSED];

const SALE_STATUS_VALID = "VALID";
const SALE_STATUS_VOIDED = "VOIDED";
const SALE_STATUSES = [SALE_STATUS_VALID, SALE_STATUS_VOIDED];

// Money that stays in the store from one close to the next shift. QR goes to the
// bank account with each sale, so every shift starts it at 0.
const CARRIED_OVER_METHODS = ["CASH"];

// The method of the drawer's cash: purchases paid from the register take it from here.
const PAYMENT_METHOD_CASH = "CASH";

module.exports = {
  SHIFT_STATUS_OPEN,
  SHIFT_STATUS_CLOSED,
  SHIFT_STATUSES,
  SALE_STATUS_VALID,
  SALE_STATUS_VOIDED,
  SALE_STATUSES,
  CARRIED_OVER_METHODS,
  PAYMENT_METHOD_CASH,
};
