const { sequelize, Sale, SaleItem, SaleVoid, Shift, ShiftExpense, Product, PaymentMethod, User } = require("../models");
const SaleErrors = require("../errors/sale.errors");
const ShiftErrors = require("../errors/shift.errors");
const { SHIFT_STATUS_OPEN, SALE_STATUS_VALID, SALE_STATUS_VOIDED } = require("../constants/sales");
const { isAdmin, findOpenShift, assertActiveMethods, getActivePaymentMethods } = require("./shift.service");
const { toCents, centsToStorage } = require("../utils/money.utils");
const { isVoidedOutsideShift } = require("../utils/sale.utils");

// Everything the sale decorator shows. A function, because Sequelize mutates include options.
const saleIncludes = () => [
  {
    model: SaleItem,
    as: "items",
    include: [{ model: Product, as: "product", attributes: ["id", "name"], paranoid: false }],
  },
  { model: PaymentMethod, as: "paymentMethod" },
  { model: User, as: "user", attributes: ["id", "name"], paranoid: false },
  { model: Shift, as: "shift", attributes: ["id", "user_id", "status", "end_datetime"] },
  {
    model: SaleVoid,
    as: "saleVoid",
    include: [
      { model: User, as: "voidedBy", attributes: ["id", "name"], paranoid: false },
      { model: ShiftExpense, as: "refundExpense" },
    ],
  },
];

const findFullSale = (id) => Sale.findByPk(id, { include: saleIncludes() });

// ADMIN sees every sale; others the sales of the open register and their own.
const isOwnSale = (user, sale) => sale.user_id === user.id;
const canViewSale = (user, sale) => isAdmin(user) || isOwnSale(user, sale) || sale.shift?.status === SHIFT_STATUS_OPEN;

const findVisibleSale = async (user, id) => {
  const sale = await findFullSale(id);
  if (!sale) throw SaleErrors.notFound();
  if (!canViewSale(user, sale)) throw SaleErrors.forbidden();
  return sale;
};

/**
 * Registers a sale of `user` in the store's open shift, at catalog prices, keeps the
 * purchase price of each product for the profit, and takes the quantities out of
 * stock. All or nothing: one invalid item stops the whole sale.
 */
const createSale = async (user, { payment_method_code, payment_reference, items }) => {
  const activeMethods = await getActivePaymentMethods();
  assertActiveMethods([payment_method_code], activeMethods);

  const saleId = await sequelize.transaction(async (transaction) => {
    // SHARE: closing the shift (FOR UPDATE) waits for this sale, and this sale
    // waits for a close already in progress, then sees the shift closed.
    const shift = await findOpenShift({ transaction, lock: transaction.LOCK.SHARE });
    if (!shift) throw ShiftErrors.required();

    // FOR UPDATE on the products: two sales of the last unit cannot both pass the stock check.
    const productIds = items.map((item) => item.product_id);
    const products = await Product.findAll({
      where: { id: productIds },
      order: [["id", "ASC"]], // same lock order in every sale, so they cannot deadlock
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const productMap = new Map(products.map((product) => [product.id, product]));

    const errors = [];
    for (const item of items) {
      const product = productMap.get(item.product_id);
      if (!product) {
        errors.push(`Product ${item.product_id} not found.`);
      } else if (product.price === null || toCents(product.price) <= 0) {
        errors.push(`Product '${product.name}' has no price.`);
      } else if (product.stock < item.quantity) {
        errors.push(`Not enough stock of '${product.name}': ${product.stock} left, ${item.quantity} requested.`);
      }
    }
    if (errors.length) throw SaleErrors.invalidItems(errors);

    const priced = items.map((item) => {
      const product = productMap.get(item.product_id);
      const unitPrice = toCents(product.price);
      return { item, product, unitPrice, subtotal: unitPrice * item.quantity };
    });
    const total = priced.reduce((acc, line) => acc + line.subtotal, 0);

    const sale = await Sale.create(
      {
        shift_id: shift.id,
        user_id: user.id,
        payment_method_code,
        payment_reference: payment_reference || null,
        total_amount: centsToStorage(total),
        status: SALE_STATUS_VALID,
      },
      { transaction }
    );

    for (const { item, product, unitPrice, subtotal } of priced) {
      await SaleItem.create(
        {
          sale_id: sale.id,
          product_id: product.id,
          quantity: item.quantity,
          unit_price: centsToStorage(unitPrice),
          unit_cost: product.base_price === null ? null : centsToStorage(toCents(product.base_price)),
          subtotal: centsToStorage(subtotal),
        },
        { transaction }
      );
      await product.decrement("stock", { by: item.quantity, transaction });
    }

    return sale.id;
  });

  return findFullSale(saleId);
};

/**
 * Voids a sale and puts its products back in stock. A SELLER only voids their own
 * sales; an ADMIN any of them.
 */
const voidSale = async (user, id, { reason_voided }) => {
  await sequelize.transaction(async (transaction) => {
    const sale = await Sale.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!sale) throw SaleErrors.notFound();

    const shift = await Shift.findByPk(sale.shift_id, { transaction, lock: transaction.LOCK.SHARE });
    if (!shift) throw SaleErrors.notFound();

    // Access first, so the state of a sale the user cannot touch is not revealed.
    if (!isAdmin(user) && !isOwnSale(user, sale)) throw SaleErrors.forbidden();
    if (sale.status === SALE_STATUS_VOIDED) throw SaleErrors.alreadyVoided();

    const items = await SaleItem.findAll({
      where: { sale_id: sale.id },
      order: [["product_id", "ASC"]],
      transaction,
    });
    for (const item of items) {
      // paranoid: false — a product deleted after the sale still gets its stock back.
      await Product.increment("stock", {
        by: item.quantity,
        where: { id: item.product_id },
        paranoid: false,
        transaction,
      });
    }

    await sale.update({ status: SALE_STATUS_VOIDED, reason_voided }, { transaction });
    await SaleVoid.create(
      {
        sale_id: sale.id,
        voided_by: user.id,
        voided_at: new Date(),
        // The SHARE lock above keeps the shift from closing meanwhile, so this is final.
        outside_shift: shift.status !== SHIFT_STATUS_OPEN,
      },
      { transaction }
    );
  });

  return findFullSale(id);
};

/**
 * Checks that the void `saleVoidId` can be refunded with `amount` and returns the
 * description of the refund expense. Locks the void row, so two refunds of the same
 * void run one after the other and the second one fails.
 */
const loadRefund = async ({ saleVoidId, amount, transaction }) => {
  const saleVoid = await SaleVoid.findByPk(saleVoidId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
    include: [
      {
        model: Sale,
        as: "sale",
        required: true,
        paranoid: false,
      },
    ],
  });
  if (!saleVoid) throw SaleErrors.voidNotFound();
  if (!isVoidedOutsideShift(saleVoid)) throw SaleErrors.refundNotAllowed();

  const existing = await ShiftExpense.findOne({
    where: { sale_void_id: saleVoid.id },
    attributes: ["id"],
    transaction,
  });
  if (existing) throw SaleErrors.alreadyRefunded();
  if (toCents(amount) > toCents(saleVoid.sale.total_amount)) throw SaleErrors.refundExceedsSale();

  return { saleVoid, description: `Devolución de la venta #${saleVoid.sale.id}` };
};

module.exports = {
  saleIncludes,
  findFullSale,
  findVisibleSale,
  createSale,
  voidSale,
  loadRefund,
};
