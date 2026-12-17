const HttpError = require("./http.error");

module.exports = {
  notFound: () => new HttpError(404, "Purchase not found"),
  supplierNotFound: () =>
    new HttpError(422, "The supplier does not exist or is inactive", {
      errors: { supplier_id: ["The supplier does not exist or is inactive."] },
    }),
  invalidItems: (errors) => new HttpError(422, errors[0], { errors: { items: errors } }),
  alreadyVoided: () => new HttpError(409, "The purchase is already voided"),
  registerClosed: () =>
    new HttpError(422, "The cash register is closed: the purchase cannot be paid from it", {
      code: "REGISTER_CLOSED",
      errors: { paid_from_register: ["The cash register is closed."] },
    }),
  stockTooLow: (products) =>
    new HttpError(409, `Units of '${products[0].name}' were already sold: the stock is not enough to void`, {
      products,
    }),
};
