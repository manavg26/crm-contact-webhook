const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const UserContact = sequelize.define(
  'UserContact',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Owner user identifier from the CRM',
    },
    name: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    primary_email: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    primary_mobile: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    phones: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      comment: 'Additional phone numbers e.g. { "secondary": "8596" }',
    },
    emails: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      comment: 'Additional emails e.g. { "secondary": "ry.@a.com", "office": "off@h.com" }',
    },
    addresses: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      comment: 'Typed addresses e.g. { "office": "ABC, sector" }',
    },
    permanent_address: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    tableName: 'user_contacts',
    timestamps: true,
    underscored: true,
  }
);

module.exports = UserContact;
