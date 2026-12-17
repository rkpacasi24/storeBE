const { PURCHASE_STATUSES, PURCHASE_STATUS_VALID } = require("../constants/purchases");

module.exports = (sequelize, DataTypes) => {
  const Purchase = sequelize.define(
    "Purchase",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      supplier_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      purchase_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      note: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      total_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      // Method of the register it was paid with (CASH, QR): it made a shift expense.
      // Null when paid outside the register.
      register_payment_method_code: {
        type: DataTypes.STRING(10),
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM(...PURCHASE_STATUSES),
        allowNull: false,
        defaultValue: PURCHASE_STATUS_VALID,
      },
      reason_voided: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      voided_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      voided_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "purchases",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  Purchase.associate = (models) => {
    Purchase.belongsTo(models.Supplier, { foreignKey: "supplier_id", as: "supplier" });
    Purchase.belongsTo(models.User, { foreignKey: "user_id", as: "user" });
    Purchase.belongsTo(models.User, { foreignKey: "voided_by", as: "voidedBy" });
    Purchase.hasMany(models.PurchaseItem, { foreignKey: "purchase_id", as: "items" });
    Purchase.hasOne(models.ShiftExpense, { foreignKey: "purchase_id", as: "registerExpense" });
  };

  return Purchase;
};
