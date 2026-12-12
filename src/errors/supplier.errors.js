const HttpError = require("./http.error");

module.exports = {
  notFound: () => new HttpError(404, "Supplier not found"),
  nameTaken: () =>
    new HttpError(409, "There is already a supplier with that name", {
      errors: { name: ["There is already a supplier with that name."] },
    }),
  alreadyInactive: () => new HttpError(409, "The supplier is already inactive"),
  alreadyActive: () => new HttpError(409, "The supplier is already active"),
  inactive: () => new HttpError(409, "Reactivate the supplier before editing it"),
};
