const express = require("express");
const router = express.Router();
const CategoryController = require("../controllers/category.controller");
const { verifyToken } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");
const { ROLE_ADMIN } = require("../constants/roles");

// Every role reads the categories (product form and filters); only ADMIN changes them.
router.use(verifyToken);
const adminOnly = requireRole(ROLE_ADMIN);

router.get("/", CategoryController.index);
router.post("/", adminOnly, CategoryController.store);
router.get("/:id", CategoryController.show);
router.put("/:id", adminOnly, CategoryController.update);
router.delete("/:id", adminOnly, CategoryController.destroy);

module.exports = router;
