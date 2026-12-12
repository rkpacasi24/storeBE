const Joi = require("joi");

const name = () => Joi.string().trim().max(150);
// DECIMAL(10, 2): at most 8 integer digits and 2 decimals.
const money = () => Joi.number().precision(2).max(99999999.99);
const stock = () => Joi.number().integer().min(0).max(2147483647);
const optionalId = () => Joi.number().integer().positive().allow(null);

const createProductSchema = Joi.object({
  name: name().required(),
  // Cost: optional, a sale never reads it.
  base_price: money().min(0).allow(null),
  // A product without a price cannot be sold, so it is required here.
  price: money().greater(0).required(),
  stock: stock().required(),
  min_stock: stock().allow(null),
  category_id: optionalId(),
  company_id: optionalId(),
});

const updateProductSchema = Joi.object({
  name: name(),
  base_price: money().min(0).allow(null),
  price: money().greater(0),
  stock: stock(),
  min_stock: stock().allow(null),
  category_id: optionalId(),
  company_id: optionalId(),
})
  .min(1)
  .messages({ "object.min": "Send at least one field to update." });

const listProductsSchema = Joi.object({
  page: Joi.number().integer().min(1),
  per_page: Joi.number().integer().min(1).max(100),
  search: Joi.string().trim().max(255).allow(""),
  category_id: Joi.number().integer().positive(),
  company_id: Joi.number().integer().positive(),
  low_stock: Joi.boolean().truthy("1").falsy("0"),
  // Soft deleted products: left out by default, "with" adds them, "only" lists just them.
  trashed: Joi.string().lowercase().valid("with", "only"),
  // The sale screen loads the whole catalog at once.
  withoutPagination: Joi.boolean().truthy("1").falsy("0"),
  sort_by: Joi.string().valid("name", "price", "stock", "created_at").default("created_at"),
  order: Joi.string().uppercase().valid("ASC", "DESC").default("DESC"),
});

module.exports = { createProductSchema, updateProductSchema, listProductsSchema };
