const express = require("express");
const router = express.Router();
const PurchaseController = require("../controllers/purchase.controller");
const { verifyToken } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireIntegerParams } = require("../middlewares/params.middleware");
const { validate, validateQuery } = require("../middlewares/validate.middleware");
const { createPurchaseSchema, voidPurchaseSchema, listPurchasesSchema } = require("../schemas/purchase.schema");
const { ROLE_ADMIN } = require("../constants/roles");

router.use(verifyToken, requireRole(ROLE_ADMIN));

router.get("/", validateQuery(listPurchasesSchema), PurchaseController.index);
router.post("/", validate(createPurchaseSchema), PurchaseController.store);
router.get("/:id", requireIntegerParams("id"), PurchaseController.show);
router.put("/:id/void", requireIntegerParams("id"), validate(voidPurchaseSchema), PurchaseController.void);

module.exports = router;
