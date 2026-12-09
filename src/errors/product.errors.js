const HttpError = require("./http.error");

module.exports = {
  notFound: () => new HttpError(404, "Product not found"),
  nameTaken: () =>
    new HttpError(409, "There is already a product with that name", {
      errors: { name: ["There is already a product with that name."] },
    }),
  categoryNotFound: () =>
    new HttpError(422, "The category does not exist", {
      errors: { category_id: ["The category does not exist."] },
    }),
  companyNotFound: () =>
    new HttpError(422, "The company does not exist", {
      errors: { company_id: ["The company does not exist."] },
    }),
  alreadyInactive: () => new HttpError(409, "The product is already inactive"),
  alreadyActive: () => new HttpError(409, "The product is already active"),
  inactive: () => new HttpError(409, "Reactivate the product before editing it"),
};
