const PurchaseService = require("../services/purchase.service");
const purchaseDecorator = require("../decorators/purchase.decorator");
const { sendError } = require("../utils/response.utils");
const { parsePagination, paginated } = require("../utils/pagination.utils");

exports.index = async (req, res) => {
  try {
    const query = req.validatedQuery;
    const { page, limit, offset } = parsePagination(query, 10);
    const { rows, count } = await PurchaseService.listPurchases(query, { limit, offset });
    return res.status(200).json(paginated({ data: rows.map(purchaseDecorator), total: count, page, limit }));
  } catch (error) {
    return sendError(res, error, "Error fetching purchases", "PURCHASE_INDEX_FAILED");
  }
};

exports.show = async (req, res) => {
  try {
    const purchase = await PurchaseService.findFullPurchase(Number(req.params.id));
    return res.status(200).json({ data: purchaseDecorator(purchase) });
  } catch (error) {
    return sendError(res, error, "Error fetching the purchase", "PURCHASE_SHOW_FAILED");
  }
};

exports.store = async (req, res) => {
  try {
    const purchase = await PurchaseService.createPurchase(req.user, req.body);
    return res.status(201).json({ data: purchaseDecorator(purchase) });
  } catch (error) {
    return sendError(res, error, "Error registering the purchase", "PURCHASE_CREATE_FAILED");
  }
};

exports.void = async (req, res) => {
  try {
    const purchase = await PurchaseService.voidPurchase(req.user, Number(req.params.id), req.body);
    return res.status(200).json({ data: purchaseDecorator(purchase) });
  } catch (error) {
    return sendError(res, error, "Error voiding the purchase", "PURCHASE_VOID_FAILED");
  }
};
