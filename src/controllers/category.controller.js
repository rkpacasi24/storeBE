const CategoryService = require("../services/category.service");
const categoryDecorator = require("../decorators/category.decorator");
const { sendError } = require("../utils/response.utils");
const { parsePagination, paginated } = require("../utils/pagination.utils");

exports.index = async (req, res) => {
  try {
    const query = req.validatedQuery;
    const { page, limit, offset } = parsePagination(query, 10);
    const { rows, count } = await CategoryService.listCategories(query, { limit, offset });
    const data = rows.map(categoryDecorator);
    // Every category: no pages to describe.
    if (query.withoutPagination) return res.status(200).json({ data, total: count });
    return res.status(200).json(paginated({ data, total: count, page, limit }));
  } catch (error) {
    return sendError(res, error, "Error fetching categories", "CATEGORY_INDEX_FAILED");
  }
};

exports.show = async (req, res) => {
  try {
    const category = await CategoryService.findCategory(Number(req.params.id));
    return res.status(200).json({ data: categoryDecorator(category) });
  } catch (error) {
    return sendError(res, error, "Error fetching the category", "CATEGORY_SHOW_FAILED");
  }
};

exports.store = async (req, res) => {
  try {
    const category = await CategoryService.createCategory(req.body);
    return res.status(201).json({ data: categoryDecorator(category) });
  } catch (error) {
    return sendError(res, error, "Error creating the category", "CATEGORY_CREATE_FAILED");
  }
};

exports.update = async (req, res) => {
  try {
    const category = await CategoryService.updateCategory(Number(req.params.id), req.body);
    return res.status(200).json({ data: categoryDecorator(category) });
  } catch (error) {
    return sendError(res, error, "Error updating the category", "CATEGORY_UPDATE_FAILED");
  }
};

exports.destroy = async (req, res) => {
  try {
    const category = await CategoryService.deactivateCategory(Number(req.params.id));
    return res.status(200).json({ data: categoryDecorator(category) });
  } catch (error) {
    return sendError(res, error, "Error deactivating the category", "CATEGORY_DEACTIVATE_FAILED");
  }
};

exports.restore = async (req, res) => {
  try {
    const category = await CategoryService.restoreCategory(Number(req.params.id));
    return res.status(200).json({ data: categoryDecorator(category) });
  } catch (error) {
    return sendError(res, error, "Error reactivating the category", "CATEGORY_RESTORE_FAILED");
  }
};
