const Joi = require("joi");

const name = () => Joi.string().trim().max(100);

const createCategorySchema = Joi.object({
  name: name().required(),
});

const updateCategorySchema = createCategorySchema;

const listCategoriesSchema = Joi.object({
  page: Joi.number().integer().min(1),
  per_page: Joi.number().integer().min(1).max(100),
  search: Joi.string().trim().max(255).allow(""),
  trashed: Joi.string().lowercase().valid("with", "only"),
  withoutPagination: Joi.boolean().truthy("1").falsy("0"),
  sort_by: Joi.string().valid("name", "created_at").default("name"),
  order: Joi.string().uppercase().valid("ASC", "DESC").default("ASC"),
});

module.exports = { createCategorySchema, updateCategorySchema, listCategoriesSchema };
