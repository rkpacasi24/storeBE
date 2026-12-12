const express = require("express");
const router = express.Router();
const SupplierController = require("../controllers/supplier.controller");
const { verifyToken } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireIntegerParams } = require("../middlewares/params.middleware");
const { validate, validateQuery } = require("../middlewares/validate.middleware");
const { createSupplierSchema, updateSupplierSchema, listSuppliersSchema } = require("../schemas/supplier.schema");
const { ROLE_ADMIN } = require("../constants/roles");

router.use(verifyToken);
const adminOnly = requireRole(ROLE_ADMIN);

router.get("/", validateQuery(listSuppliersSchema), SupplierController.index);
router.post("/", adminOnly, validate(createSupplierSchema), SupplierController.store);
router.get("/:id", requireIntegerParams("id"), SupplierController.show);
router.put("/:id", adminOnly, requireIntegerParams("id"), validate(updateSupplierSchema), SupplierController.update);
router.delete("/:id", adminOnly, requireIntegerParams("id"), SupplierController.destroy);
router.put("/:id/restore", adminOnly, requireIntegerParams("id"), SupplierController.restore);

module.exports = router;
