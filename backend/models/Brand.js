import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Brand = sequelize.define(
  'Brand',
  {
    name: {
      type: DataTypes.STRING(60),
      allowNull: false,
      set(value) {
        this.setDataValue('name', String(value ?? '').trim());
      },
    },
  },
  {
    tableName: 'brands',
    // The utf8mb4_unicode_ci collation ignores case, so "nike" and "Nike" count as the same brand.
    indexes: [{ name: 'name', unique: true, fields: ['name'] }],
  }
);

export default Brand;
