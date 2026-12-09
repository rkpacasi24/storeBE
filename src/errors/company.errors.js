const HttpError = require("./http.error");

module.exports = {
  notFound: () => new HttpError(404, "Company not found"),
  nameTaken: () =>
    new HttpError(409, "There is already a company with that name", {
      errors: { name: ["There is already a company with that name."] },
    }),
  alreadyInactive: () => new HttpError(409, "The company is already inactive"),
  alreadyActive: () => new HttpError(409, "The company is already active"),
  inactive: () => new HttpError(409, "Reactivate the company before editing it"),
};
