const Joi = require("joi");

const name = () => Joi.string().trim().max(150);
const phone = () =>
  Joi.string()
    .trim()
    .max(20)
    .pattern(/^[0-9+\- ]+$/)
    .allow(null, "");

const createSupplierSchema = Joi.object({
  name: name().required(),
  phone: phone(),
});

const updateSupplierSchema = Joi.object({
  name: name(),
  phone: phone(),
})
  .min(1)
  .messages({ "object.min": "Send at least one field to update." });

const listSuppliersSchema = Joi.object({
  page: Joi.number().integer().min(1),
  per_page: Joi.number().integer().min(1).max(100),
  search: Joi.string().trim().max(255).allow(""),
  trashed: Joi.string().lowercase().valid("with", "only"),
  withoutPagination: Joi.boolean().truthy("1").falsy("0"),
  sort_by: Joi.string().valid("name", "created_at").default("name"),
  order: Joi.string().uppercase().valid("ASC", "DESC").default("ASC"),
});

module.exports = { createSupplierSchema, updateSupplierSchema, listSuppliersSchema };
