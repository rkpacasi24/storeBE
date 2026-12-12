const SupplierService = require("../services/supplier.service");
const supplierDecorator = require("../decorators/supplier.decorator");
const { sendError } = require("../utils/response.utils");
const { parsePagination, paginated } = require("../utils/pagination.utils");

exports.index = async (req, res) => {
  try {
    const query = req.validatedQuery;
    const { page, limit, offset } = parsePagination(query, 10);
    const { rows, count } = await SupplierService.listSuppliers(query, { limit, offset });
    const data = rows.map(supplierDecorator);
    if (query.withoutPagination) return res.status(200).json({ data, total: count });
    return res.status(200).json(paginated({ data, total: count, page, limit }));
  } catch (error) {
    return sendError(res, error, "Error fetching suppliers", "SUPPLIER_INDEX_FAILED");
  }
};

exports.show = async (req, res) => {
  try {
    const supplier = await SupplierService.findSupplier(Number(req.params.id));
    return res.status(200).json({ data: supplierDecorator(supplier) });
  } catch (error) {
    return sendError(res, error, "Error fetching the supplier", "SUPPLIER_SHOW_FAILED");
  }
};

exports.store = async (req, res) => {
  try {
    const supplier = await SupplierService.createSupplier(req.body);
    return res.status(201).json({ data: supplierDecorator(supplier) });
  } catch (error) {
    return sendError(res, error, "Error creating the supplier", "SUPPLIER_CREATE_FAILED");
  }
};

exports.update = async (req, res) => {
  try {
    const supplier = await SupplierService.updateSupplier(Number(req.params.id), req.body);
    return res.status(200).json({ data: supplierDecorator(supplier) });
  } catch (error) {
    return sendError(res, error, "Error updating the supplier", "SUPPLIER_UPDATE_FAILED");
  }
};

exports.destroy = async (req, res) => {
  try {
    const supplier = await SupplierService.deactivateSupplier(Number(req.params.id));
    return res.status(200).json({ data: supplierDecorator(supplier) });
  } catch (error) {
    return sendError(res, error, "Error deactivating the supplier", "SUPPLIER_DEACTIVATE_FAILED");
  }
};

exports.restore = async (req, res) => {
  try {
    const supplier = await SupplierService.restoreSupplier(Number(req.params.id));
    return res.status(200).json({ data: supplierDecorator(supplier) });
  } catch (error) {
    return sendError(res, error, "Error reactivating the supplier", "SUPPLIER_RESTORE_FAILED");
  }
};
