const Joi = require("joi");

const MAX_DAYS = 92;

const day = () =>
  Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .messages({ "string.pattern.base": "The {#label} must be a date in YYYY-MM-DD format." });

const dailyProfitSchema = Joi.object({
  from: day().required(),
  to: day().required(),
}).custom((value, helpers) => {
  if (value.to < value.from) return helpers.message("'to' must not be before 'from'.");
  const days = (Date.parse(`${value.to}T00:00:00Z`) - Date.parse(`${value.from}T00:00:00Z`)) / 86400000 + 1;
  if (days > MAX_DAYS) return helpers.message(`The range can have at most ${MAX_DAYS} days.`);
  return value;
});

module.exports = { dailyProfitSchema };
