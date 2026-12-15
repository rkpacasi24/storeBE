const { Op } = require("sequelize");
const { sequelize, Purchase, PurchaseItem, Product, Supplier, User } = require("../models");
const PurchaseErrors = require("../errors/purchase.errors");
const { PURCHASE_STATUS_VALID, PURCHASE_STATUS_VOIDED } = require("../constants/purchases");
const { toCents, centsToStorage } = require("../utils/money.utils");
const { today } = require("../utils/date.utils");

// Functions, because Sequelize mutates include options.
const withSupplier = () => ({ model: Supplier, as: "supplier", attributes: ["id", "name", "phone"], paranoid: false });
const withUser = (as) => ({ model: User, as, attributes: ["id", "name"], paranoid: false });

const findFullPurchase = async (id) => {
  const purchase = await Purchase.findByPk(id, {
    include: [
      withSupplier(),
      withUser("user"),
      withUser("voidedBy"),
      {
        model: PurchaseItem,
        as: "items",
        include: [{ model: Product, as: "product", attributes: ["id", "name"], paranoid: false }],
      },
    ],
    order: [[{ model: PurchaseItem, as: "items" }, "id", "ASC"]],
  });
  if (!purchase) throw PurchaseErrors.notFound();
  return purchase;
};

const listPurchases = ({ supplier_id, from, to }, { limit, offset }) => {
  const where = {};
  if (supplier_id) where.supplier_id = supplier_id;
  if (from || to) {
    where.purchase_date = { ...(from && { [Op.gte]: from }), ...(to && { [Op.lte]: to }) };
  }
  return Purchase.findAndCountAll({
    where,
    attributes: {
      include: [
        [
          sequelize.literal("(SELECT COUNT(*) FROM purchase_items WHERE purchase_items.purchase_id = Purchase.id)"),
          "items_count",
        ],
      ],
    },
    include: [withSupplier(), withUser("user"), withUser("voidedBy")],
    order: [
      ["purchase_date", "DESC"],
      ["id", "DESC"],
    ],
    limit,
    offset,
  });
};

/**
 * Registers a purchase, adds the units to stock and sets each product's cost to the
 * unit cost paid. All or nothing: one invalid product stops the whole purchase.
 */
const createPurchase = async (user, { supplier_id, purchase_date, note, items }) => {
  const purchaseId = await sequelize.transaction(async (transaction) => {
    const supplier = await Supplier.findByPk(supplier_id, { attributes: ["id"], transaction });
    if (!supplier) throw PurchaseErrors.supplierNotFound();

    const products = await Product.findAll({
      where: { id: items.map((item) => item.product_id) },
      order: [["id", "ASC"]], // same lock order as sales, so they cannot deadlock
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const productMap = new Map(products.map((product) => [product.id, product]));
    const missing = items.filter((item) => !productMap.has(item.product_id));
    if (missing.length) {
      throw PurchaseErrors.invalidItems(missing.map((item) => `Product ${item.product_id} not found or inactive.`));
    }

    const lines = items.map((item) => {
      const total = toCents(item.total);
      return { item, product: productMap.get(item.product_id), total, unitCost: Math.round(total / item.quantity) };
    });

    const purchase = await Purchase.create(
      {
        supplier_id,
        user_id: user.id,
        purchase_date: purchase_date ?? today(),
        note: note || null,
        total_amount: centsToStorage(lines.reduce((acc, line) => acc + line.total, 0)),
        status: PURCHASE_STATUS_VALID,
      },
      { transaction }
    );

    for (const { item, product, total, unitCost } of lines) {
      await PurchaseItem.create(
        {
          purchase_id: purchase.id,
          product_id: product.id,
          quantity: item.quantity,
          total: centsToStorage(total),
          unit_cost: centsToStorage(unitCost),
          expiry_date: item.expiry_date ?? null,
        },
        { transaction }
      );
      await product.update(
        { stock: product.stock + item.quantity, base_price: centsToStorage(unitCost) },
        { transaction }
      );
    }

    return purchase.id;
  });

  return findFullPurchase(purchaseId);
};

/** Voids a purchase and takes its units back out of stock; the product costs stay as they are. */
const voidPurchase = async (user, id, { reason_voided }) => {
  await sequelize.transaction(async (transaction) => {
    const purchase = await Purchase.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!purchase) throw PurchaseErrors.notFound();
    if (purchase.status === PURCHASE_STATUS_VOIDED) throw PurchaseErrors.alreadyVoided();

    const items = await PurchaseItem.findAll({ where: { purchase_id: purchase.id }, transaction });
    // paranoid: false — a product deactivated after the purchase still gives its units back.
    const products = await Product.findAll({
      where: { id: items.map((item) => item.product_id) },
      order: [["id", "ASC"]],
      paranoid: false,
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const productMap = new Map(products.map((product) => [product.id, product]));

    const short = items
      .map((item) => ({ item, product: productMap.get(item.product_id) }))
      .filter(({ item, product }) => product.stock < item.quantity);
    if (short.length) {
      throw PurchaseErrors.stockTooLow(
        short.map(({ item, product }) => ({
          id: product.id,
          name: product.name,
          stock: product.stock,
          quantity: item.quantity,
        }))
      );
    }

    for (const item of items) {
      await productMap.get(item.product_id).decrement("stock", { by: item.quantity, transaction });
    }
    await purchase.update(
      { status: PURCHASE_STATUS_VOIDED, reason_voided, voided_by: user.id, voided_at: new Date() },
      { transaction }
    );
  });

  return findFullPurchase(id);
};

module.exports = { listPurchases, findFullPurchase, createPurchase, voidPurchase };
