const Joi = require("joi");
const { today } = require("../utils/date.utils");
const { PURCHASE_PAID_OUTSIDE, REGISTER_PAYMENT_METHODS } = require("../constants/sales");

const id = () => Joi.number().integer().positive();
const date = () => Joi.date().iso().raw();

const createPurchaseSchema = Joi.object({
  supplier_id: id().required(),
  // Without it the purchase takes today's date. Compared as text with the store's date, not in UTC.
  purchase_date: date()
    .custom((value, helpers) => (value.toISOString().slice(0, 10) > today() ? helpers.error("date.future") : value))
    .messages({ "date.future": "The purchase date cannot be in the future." }),
  note: Joi.string().trim().max(255).allow("", null),
  // Paid from the open register (CASH or QR): it becomes an expense of that shift.
  paid_with: Joi.string()
    .trim()
    .uppercase()
    .valid(PURCHASE_PAID_OUTSIDE, ...REGISTER_PAYMENT_METHODS)
    .default(PURCHASE_PAID_OUTSIDE),
  items: Joi.array()
    .items(
      Joi.object({
        product_id: id().required(),
        quantity: Joi.number().integer().min(1).max(1000000).required(),
        total: Joi.number().precision(2).greater(0).max(9999999.99).required(),
        expiry_date: date().allow(null),
      })
    )
    .unique("product_id")
    .messages({ "array.unique": "A product can only appear once in a purchase." })
    .min(1)
    .max(100)
    .required(),
});

const voidPurchaseSchema = Joi.object({
  reason_voided: Joi.string().trim().min(3).max(255).required(),
});

const listPurchasesSchema = Joi.object({
  page: Joi.number().integer().min(1),
  per_page: Joi.number().integer().min(1).max(100),
  supplier_id: id(),
  from: date(),
  to: date().min(Joi.ref("from")),
});

module.exports = { createPurchaseSchema, voidPurchaseSchema, listPurchasesSchema };
