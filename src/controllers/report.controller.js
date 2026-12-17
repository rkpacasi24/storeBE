const ReportService = require("../services/report.service");
const { sendError } = require("../utils/response.utils");

exports.daily = async (req, res) => {
  try {
    const { from, to } = req.validatedQuery;
    return res.status(200).json({ data: await ReportService.dailyProfit(from, to) });
  } catch (error) {
    return sendError(res, error, "Error fetching the daily report", "REPORT_DAILY_FAILED");
  }
};
