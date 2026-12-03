import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Category = sequelize.define(
  'Category',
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
    tableName: 'categories',
    // The utf8mb4_unicode_ci collation ignores case, so "shoes" and "Shoes" count as the same category.
    indexes: [{ name: 'name', unique: true, fields: ['name'] }],
  }
);

export default Category;
