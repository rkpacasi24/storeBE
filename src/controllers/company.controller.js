const CompanyService = require("../services/company.service");
const companyDecorator = require("../decorators/company.decorator");
const { sendError } = require("../utils/response.utils");
const { parsePagination, paginated } = require("../utils/pagination.utils");

exports.index = async (req, res) => {
  try {
    const query = req.validatedQuery;
    const { page, limit, offset } = parsePagination(query, 10);
    const { rows, count } = await CompanyService.listCompanies(query, { limit, offset });
    const data = rows.map(companyDecorator);
    if (query.withoutPagination) return res.status(200).json({ data, total: count });
    return res.status(200).json(paginated({ data, total: count, page, limit }));
  } catch (error) {
    return sendError(res, error, "Error fetching companies", "COMPANY_INDEX_FAILED");
  }
};

exports.show = async (req, res) => {
  try {
    const company = await CompanyService.findCompany(Number(req.params.id));
    return res.status(200).json({ data: companyDecorator(company) });
  } catch (error) {
    return sendError(res, error, "Error fetching the company", "COMPANY_SHOW_FAILED");
  }
};

exports.store = async (req, res) => {
  try {
    const company = await CompanyService.createCompany(req.body);
    return res.status(201).json({ data: companyDecorator(company) });
  } catch (error) {
    return sendError(res, error, "Error creating the company", "COMPANY_CREATE_FAILED");
  }
};

exports.update = async (req, res) => {
  try {
    const company = await CompanyService.updateCompany(Number(req.params.id), req.body);
    return res.status(200).json({ data: companyDecorator(company) });
  } catch (error) {
    return sendError(res, error, "Error updating the company", "COMPANY_UPDATE_FAILED");
  }
};

exports.destroy = async (req, res) => {
  try {
    const company = await CompanyService.deactivateCompany(Number(req.params.id));
    return res.status(200).json({ data: companyDecorator(company) });
  } catch (error) {
    return sendError(res, error, "Error deactivating the company", "COMPANY_DEACTIVATE_FAILED");
  }
};

exports.restore = async (req, res) => {
  try {
    const company = await CompanyService.restoreCompany(Number(req.params.id));
    return res.status(200).json({ data: companyDecorator(company) });
  } catch (error) {
    return sendError(res, error, "Error reactivating the company", "COMPANY_RESTORE_FAILED");
  }
};
