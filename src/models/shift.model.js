const { SHIFT_STATUSES, SHIFT_STATUS_OPEN } = require("../constants/sales");

module.exports = (sequelize, DataTypes) => {
  const Shift = sequelize.define(
    "Shift",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM(...SHIFT_STATUSES),
        allowNull: false,
        defaultValue: SHIFT_STATUS_OPEN,
      },
      start_datetime: {
        type: DataTypes.DATE(3),
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      end_datetime: {
        // DATE(3): a void and a close in the same second must still be ordered.
        type: DataTypes.DATE(3),
        allowNull: true,
      },
      closed_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      initial_balance: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
        // MariaDB stores JSON as LONGTEXT, so the driver hands back a string.
        get() {
          const value = this.getDataValue("initial_balance");
          return typeof value === "string" ? JSON.parse(value) : (value ?? []);
        },
      },
      // What was counted at the last close when this shift opened; null if there was none.
      previous_balance: {
        type: DataTypes.JSON,
        allowNull: true,
        get() {
          const value = this.getDataValue("previous_balance");
          return typeof value === "string" ? JSON.parse(value) : (value ?? null);
        },
      },
      total_discrepancy: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      closing_notes: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
    },
    {
      tableName: "shifts",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  Shift.associate = (models) => {
    Shift.belongsTo(models.User, { foreignKey: "user_id", as: "user" });
    Shift.belongsTo(models.User, { foreignKey: "closed_by", as: "closedBy" });
    Shift.hasMany(models.Sale, { foreignKey: "shift_id", as: "sales" });
    Shift.hasMany(models.ShiftExpense, { foreignKey: "shift_id", as: "expenses" });
    Shift.hasMany(models.ShiftReconciliation, { foreignKey: "shift_id", as: "reconciliations" });
  };

  return Shift;
};
