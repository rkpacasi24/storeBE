const { Op } = require("sequelize");
const { sequelize, Shift, Sale, User, ShiftReconciliation } = require("../models");
const ShiftService = require("../services/shift.service");
const ReportService = require("../services/report.service");
const { saleIncludes } = require("../services/sale.service");
const shiftDecorator = require("../decorators/shift.decorator");
const saleDecorator = require("../decorators/sale.decorator");
const { sendError } = require("../utils/response.utils");
const { parsePagination, paginated } = require("../utils/pagination.utils");
const { today, startOfDay, endOfDay } = require("../utils/date.utils");

// Sales that count in a shift: valid ones, and those voided after it closed
// (they were valid when the drawer was counted). Same rule as getShiftTotals.
const TOTAL_SALES_SQL = `(
  SELECT COALESCE(SUM(s.total_amount), 0)
  FROM sales s
  WHERE s.shift_id = Shift.id
    AND s.deleted_at IS NULL
    AND (s.status = 'VALID' OR EXISTS (
      SELECT 1 FROM sale_voids sv WHERE sv.sale_id = s.id AND sv.outside_shift
    ))
)`;

// Who opened and who closed the shift.
const userIncludes = () => [
  { model: User, as: "user", attributes: ["id", "name"], paranoid: false },
  { model: User, as: "closedBy", attributes: ["id", "name"], paranoid: false },
];

exports.open = async (req, res) => {
  try {
    const { shift, created } = await ShiftService.openShift(req.user, req.body);
    const totals = ShiftService.totalsToResponse(await ShiftService.getShiftTotals(shift));
    // 200 when the user already had an open shift: nothing new was created.
    return res.status(created ? 201 : 200).json({ data: shiftDecorator(shift, { totals }) });
  } catch (error) {
    return sendError(res, error, "Error opening the shift", "SHIFT_OPEN_FAILED");
  }
};

// The store's open shift with its totals and today's sales. Without one, what was
// counted at the last close, to propose it as the next initial balance.
exports.active = async (req, res) => {
  try {
    const shift = await ShiftService.findOpenShift({ include: userIncludes() });
    if (!shift) {
      return res.status(404).json({
        active: false,
        message: "No open shift",
        last_close_balance: await ShiftService.getLastCloseBalance(),
      });
    }

    const [totals, todaySales, todayProfit] = await Promise.all([
      ShiftService.getShiftTotals(shift),
      ShiftService.getTodaySales(req.user),
      // The profit is for ADMIN only.
      ShiftService.isAdmin(req.user) ? ReportService.dailyProfit(today(), today()) : null,
    ]);
    if (todayProfit) {
      todaySales.profit = { ...todayProfit.total };
      delete todaySales.profit.by_seller;
    }
    return res.status(200).json({
      active: true,
      data: shiftDecorator(shift, { totals: ShiftService.totalsToResponse(totals), today: todaySales }),
    });
  } catch (error) {
    return sendError(res, error, "Error checking the open shift", "SHIFT_ACTIVE_FAILED");
  }
};

exports.close = async (req, res) => {
  try {
    const { shift, reconciliations, totals } = await ShiftService.closeShift(req.user, Number(req.params.id), req.body);
    const profit = await ReportService.shiftProfit(shift.id);
    return res.status(200).json({
      data: shiftDecorator(shift, { reconciliations, totals: ShiftService.totalsToResponse(totals), profit }),
    });
  } catch (error) {
    return sendError(res, error, "Error closing the shift", "SHIFT_CLOSE_FAILED");
  }
};

exports.index = async (req, res) => {
  try {
    const query = req.validatedQuery;
    const { page, limit, offset } = parsePagination(query, 10);
    const where = {};

    if (query.status) where.status = query.status;
    if (query.user_id) where.user_id = query.user_id;
    if (query.has_discrepancy === true) where.total_discrepancy = { [Op.ne]: 0 };
    if (query.has_discrepancy === false) where.total_discrepancy = 0;
    // Days of the store's time zone.
    if (query.from || query.to) {
      where.start_datetime = {
        ...(query.from && { [Op.gte]: startOfDay(query.from) }),
        ...(query.to && { [Op.lt]: endOfDay(query.to) }),
      };
    }

    // A SELLER only sees the open shift: the history of closes is for ADMIN.
    const scopedWhere = ShiftService.visibleShiftsWhere(req.user, where);
    const { rows, count } = await Shift.findAndCountAll({
      where: scopedWhere,
      attributes: { include: [[sequelize.literal(TOTAL_SALES_SQL), "total_sales"]] },
      include: userIncludes(),
      order: [["start_datetime", "DESC"]],
      limit,
      offset,
      distinct: true,
    });

    const data = rows.map((shift) => shiftDecorator(shift, { totalSales: shift.get("total_sales") }));
    return res.status(200).json(paginated({ data, total: count, page, limit }));
  } catch (error) {
    return sendError(res, error, "Error fetching shifts", "SHIFT_INDEX_FAILED");
  }
};

exports.show = async (req, res) => {
  try {
    const visible = await ShiftService.findVisibleShift(req.user, Number(req.params.id));
    const [shift, reconciliations, totals, profit] = await Promise.all([
      Shift.findByPk(visible.id, { include: userIncludes() }),
      ShiftReconciliation.findAll({ where: { shift_id: visible.id }, order: [["payment_method_code", "ASC"]] }),
      ShiftService.getShiftTotals(visible),
      ShiftService.isAdmin(req.user) ? ReportService.shiftProfit(visible.id) : undefined,
    ]);

    return res.status(200).json({
      data: shiftDecorator(shift, {
        reconciliations,
        totals: ShiftService.totalsToResponse(totals),
        profit,
      }),
    });
  } catch (error) {
    return sendError(res, error, "Error fetching the shift", "SHIFT_SHOW_FAILED");
  }
};

exports.sales = async (req, res) => {
  try {
    const shift = await ShiftService.findVisibleShift(req.user, Number(req.params.id));
    const query = req.validatedQuery;
    const { page, limit, offset } = parsePagination(query, 20);
    const where = {
      shift_id: shift.id,
      ...(query.status !== "ALL" && { status: query.status }),
      ...(query.user_id && { user_id: query.user_id }),
    };

    const [total, rows] = await Promise.all([
      Sale.count({ where }),
      Sale.findAll({
        where,
        include: saleIncludes(),
        order: [
          ["created_at", "DESC"],
          ["id", "DESC"],
        ],
        limit,
        offset,
      }),
    ]);

    return res.status(200).json(paginated({ data: rows.map(saleDecorator), total, page, limit }));
  } catch (error) {
    return sendError(res, error, "Error fetching the shift sales", "SHIFT_SALES_FAILED");
  }
};
