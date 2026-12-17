const express = require("express");
const router = express.Router();
const ReportController = require("../controllers/report.controller");
const { verifyToken } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { validateQuery } = require("../middlewares/validate.middleware");
const { dailyProfitSchema } = require("../schemas/report.schema");
const { ROLE_ADMIN } = require("../constants/roles");

router.use(verifyToken, requireRole(ROLE_ADMIN));

router.get("/daily", validateQuery(dailyProfitSchema), ReportController.daily);

module.exports = router;
