const express = require("express");
const router = express.Router();
const CompanyController = require("../controllers/company.controller");
const { verifyToken } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireIntegerParams } = require("../middlewares/params.middleware");
const { validate, validateQuery } = require("../middlewares/validate.middleware");
const { createCompanySchema, updateCompanySchema, listCompaniesSchema } = require("../schemas/company.schema");
const { ROLE_ADMIN } = require("../constants/roles");

router.use(verifyToken);
const adminOnly = requireRole(ROLE_ADMIN);

router.get("/", validateQuery(listCompaniesSchema), CompanyController.index);
router.post("/", adminOnly, validate(createCompanySchema), CompanyController.store);
router.get("/:id", requireIntegerParams("id"), CompanyController.show);
router.put("/:id", adminOnly, requireIntegerParams("id"), validate(updateCompanySchema), CompanyController.update);
router.delete("/:id", adminOnly, requireIntegerParams("id"), CompanyController.destroy);
router.put("/:id/restore", adminOnly, requireIntegerParams("id"), CompanyController.restore);

module.exports = router;
