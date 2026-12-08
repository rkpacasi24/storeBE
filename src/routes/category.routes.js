const express = require("express");
const router = express.Router();
const CategoryController = require("../controllers/category.controller");
const { verifyToken } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { requireIntegerParams } = require("../middlewares/params.middleware");
const { validate, validateQuery } = require("../middlewares/validate.middleware");
const { createCategorySchema, updateCategorySchema, listCategoriesSchema } = require("../schemas/category.schema");
const { ROLE_ADMIN } = require("../constants/roles");

// Every role reads the categories (product form and filters); only ADMIN changes them.
router.use(verifyToken);
const adminOnly = requireRole(ROLE_ADMIN);

router.get("/", validateQuery(listCategoriesSchema), CategoryController.index);
router.post("/", adminOnly, validate(createCategorySchema), CategoryController.store);
router.get("/:id", requireIntegerParams("id"), CategoryController.show);
router.put("/:id", adminOnly, requireIntegerParams("id"), validate(updateCategorySchema), CategoryController.update);
router.delete("/:id", adminOnly, requireIntegerParams("id"), CategoryController.destroy);
router.put("/:id/restore", adminOnly, requireIntegerParams("id"), CategoryController.restore);

module.exports = router;
