const Joi = require("joi");
const { SHIFT_STATUSES, SALE_STATUSES } = require("../constants/sales");

const date = () =>
  Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .messages({
      "string.pattern.base": "The {#label} must be a date in YYYY-MM-DD format.",
    });

const pagination = {
  page: Joi.number().integer().min(1),
  per_page: Joi.number().integer().min(1).max(100),
};

const listShiftsSchema = Joi.object({
  ...pagination,
  status: Joi.string()
    .uppercase()
    .valid(...SHIFT_STATUSES),
  user_id: Joi.number().integer().positive(),
  from: date(),
  to: date(),
  has_discrepancy: Joi.boolean(),
});

const listShiftSalesSchema = Joi.object({
  ...pagination,
  status: Joi.string()
    .uppercase()
    .valid(...SALE_STATUSES, "ALL")
    .default("ALL"),
  user_id: Joi.number().integer().positive(),
});

const listVoidedSalesSchema = Joi.object({
  ...pagination,
  refund_pending: Joi.boolean(),
});

module.exports = { listShiftsSchema, listShiftSalesSchema, listVoidedSalesSchema };
