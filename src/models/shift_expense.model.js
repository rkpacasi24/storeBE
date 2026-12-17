module.exports = (sequelize, DataTypes) => {
  const ShiftExpense = sequelize.define(
    "ShiftExpense",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      shift_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      payment_method_code: {
        type: DataTypes.STRING(10),
        allowNull: false,
      },
      amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      sale_void_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      // Made by a purchase paid from the register: voiding the purchase removes it.
      purchase_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: "shift_expenses",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  ShiftExpense.associate = (models) => {
    ShiftExpense.belongsTo(models.Shift, { foreignKey: "shift_id", as: "shift" });
    ShiftExpense.belongsTo(models.User, { foreignKey: "user_id", as: "user" });
    ShiftExpense.belongsTo(models.PaymentMethod, { foreignKey: "payment_method_code", as: "paymentMethod" });
    ShiftExpense.belongsTo(models.SaleVoid, { foreignKey: "sale_void_id", as: "saleVoid" });
    ShiftExpense.belongsTo(models.Purchase, { foreignKey: "purchase_id", as: "purchase" });
  };

  return ShiftExpense;
};
