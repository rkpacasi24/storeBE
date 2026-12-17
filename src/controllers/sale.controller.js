const { Op } = require("sequelize");
const { sequelize, Sale } = require("../models");
const SaleService = require("../services/sale.service");
const { isAdmin } = require("../services/shift.service");
const saleDecorator = require("../decorators/sale.decorator");
const { sendError } = require("../utils/response.utils");
const { parsePagination, paginated } = require("../utils/pagination.utils");
const { SALE_STATUS_VOIDED } = require("../constants/sales");

// Voided after its shift closed and not given back yet.
// Same rule as isVoidedOutsideShift (utils/sale.utils.js).
const REFUND_PENDING_SQL = `EXISTS (
  SELECT 1 FROM sale_voids sv
  WHERE sv.sale_id = Sale.id
    AND sv.outside_shift
    AND NOT EXISTS (SELECT 1 FROM shift_expenses se WHERE se.sale_void_id = sv.id)
)`;

exports.store = async (req, res) => {
  try {
    const sale = await SaleService.createSale(req.user, req.body);
    return res.status(201).json({ data: saleDecorator(sale) });
  } catch (error) {
    return sendError(res, error, "Error creating the sale", "SALE_CREATE_FAILED");
  }
};

exports.show = async (req, res) => {
  try {
    const sale = await SaleService.findVisibleSale(req.user, Number(req.params.id));
    return res.status(200).json({ data: saleDecorator(sale) });
  } catch (error) {
    return sendError(res, error, "Error fetching the sale", "SALE_SHOW_FAILED");
  }
};

exports.void = async (req, res) => {
  try {
    const sale = await SaleService.voidSale(req.user, Number(req.params.id), req.body);
    return res.status(200).json({ data: saleDecorator(sale) });
  } catch (error) {
    return sendError(res, error, "Error voiding the sale", "SALE_VOID_FAILED");
  }
};

// Voided sales; with refund_pending=true, only those still to be given back.
exports.voided = async (req, res) => {
  try {
    const query = req.validatedQuery;
    const { page, limit, offset } = parsePagination(query, 20);
    const conditions = [{ status: SALE_STATUS_VOIDED }];
    if (query.refund_pending === true) conditions.push(sequelize.literal(REFUND_PENDING_SQL));
    if (query.refund_pending === false) conditions.push(sequelize.literal(`NOT ${REFUND_PENDING_SQL}`));
    // A SELLER sees their own sales only.
    if (!isAdmin(req.user)) conditions.push({ user_id: req.user.id });
    const where = { [Op.and]: conditions };

    const [total, rows] = await Promise.all([
      Sale.count({ where }),
      Sale.findAll({
        where,
        include: SaleService.saleIncludes(),
        order: [
          ["updated_at", "DESC"],
          ["id", "DESC"],
        ],
        limit,
        offset,
      }),
    ]);

    return res.status(200).json(paginated({ data: rows.map(saleDecorator), total, page, limit }));
  } catch (error) {
    return sendError(res, error, "Error fetching voided sales", "SALE_VOIDED_FAILED");
  }
};
