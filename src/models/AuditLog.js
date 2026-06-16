const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AuditLog = sequelize.define(
  'AuditLog',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    changed_by: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'user_id of the owner whose contact was updated',
    },
    table_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    table_id: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Primary key of the changed record',
    },
    field: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Column name that changed',
    },
    previous_value: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    new_value: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'audit_logs',
    timestamps: true,
    underscored: true,
    createdAt: 'updated_at',
    updatedAt: false,
  }
);

module.exports = AuditLog;
