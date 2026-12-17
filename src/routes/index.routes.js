const express = require("express");
const router = express.Router();

const authRoutes = require("./auth.routes");
const categoryRoutes = require("./category.routes");
const productRoutes = require("./product.routes");
const companyRoutes = require("./company.routes");
const shiftRoutes = require("./shift.routes");
const saleRoutes = require("./sale.routes");
const paymentMethodRoutes = require("./paymentMethod.routes");
const userRoutes = require("./user.routes");
const supplierRoutes = require("./supplier.routes");
const purchaseRoutes = require("./purchase.routes");
const reportRoutes = require("./report.routes");

router.use("/auth", authRoutes);
router.use("/category", categoryRoutes);
router.use("/company", companyRoutes);
router.use("/product", productRoutes);
router.use("/shift", shiftRoutes);
router.use("/sale", saleRoutes);
router.use("/payment-method", paymentMethodRoutes);
router.use("/user", userRoutes);
router.use("/supplier", supplierRoutes);
router.use("/purchase", purchaseRoutes);
router.use("/report", reportRoutes);

router.use("/", (req, res) => {
  res.json("Route not found");
});

module.exports = router;
