const HttpError = require("./http.error");

module.exports = {
  notFound: () => new HttpError(404, "Category not found"),
  nameTaken: () =>
    new HttpError(409, "There is already a category with that name", {
      errors: { name: ["There is already a category with that name."] },
    }),
  alreadyInactive: () => new HttpError(409, "The category is already inactive"),
  alreadyActive: () => new HttpError(409, "The category is already active"),
  inactive: () => new HttpError(409, "Reactivate the category before editing it"),
};
