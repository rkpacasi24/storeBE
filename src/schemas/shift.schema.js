const Joi = require("joi");

const paymentMethodCode = () => Joi.string().trim().uppercase().max(10);

// Without initial_balance the shift opens with what was counted at the last close.
const openShiftSchema = Joi.object({
  initial_balance: Joi.array()
    .items(
      Joi.object({
        payment_method_code: paymentMethodCode().required(),
        amount: Joi.number().precision(2).min(0).required(),
      })
    )
    .unique("payment_method_code"),
});

const closeShiftSchema = Joi.object({
  report: Joi.array()
    .items(
      Joi.object({
        payment_method_code: paymentMethodCode().required(),
        physical_amount: Joi.number().precision(2).min(0).required(),
        adjustment_reason: Joi.string().trim().max(255).allow("", null),
      })
    )
    .unique("payment_method_code")
    .min(1)
    .required(),
  closing_notes: Joi.string().trim().max(500).allow("", null),
});

const shiftExpenseSchema = Joi.object({
  payment_method_code: paymentMethodCode().required(),
  amount: Joi.number().precision(2).min(0.01).required(),
  sale_void_id: Joi.number().integer().positive().allow(null),
  // A refund writes its own description.
  description: Joi.string()
    .trim()
    .max(255)
    .when("sale_void_id", {
      is: Joi.number().required(),
      then: Joi.optional().allow(""),
      otherwise: Joi.required(),
    }),
});

module.exports = { paymentMethodCode, openShiftSchema, closeShiftSchema, shiftExpenseSchema };
