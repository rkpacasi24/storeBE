const HttpError = require("./http.error");

module.exports = {
  notFound: () => new HttpError(404, "Shift not found"),
  forbidden: () => new HttpError(403, "You are not allowed to access this shift"),
  closeAdminOnly: () => new HttpError(403, "Only an administrator can close the cash register"),
  notOpen: () => new HttpError(422, "The shift is already closed"),
  required: () =>
    new HttpError(403, "The cash register is closed: open it to keep selling", { code: "SHIFT_REQUIRED" }),
  unknownPaymentMethods: (codes) =>
    new HttpError(422, `Unknown or inactive payment methods: ${codes.join(", ")}`, { codes }),
  missingPaymentMethods: (missing) => new HttpError(422, "All active payment methods must be reported", { missing }),
  expenseNotFound: () => new HttpError(404, "Expense not found"),
  purchaseExpense: () =>
    new HttpError(409, "This expense was made by a purchase: void the purchase instead", { code: "PURCHASE_EXPENSE" }),
  expenseOfOtherUser: () =>
    new HttpError(403, "Only the user who registered the expense or an administrator can delete it"),
};
