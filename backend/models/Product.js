import { randomBytes } from 'node:crypto';
import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Product = sequelize.define(
  'Product',
  {
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      set(value) {
        this.setDataValue('name', String(value ?? '').trim());
      },
    },
    description: { type: DataTypes.TEXT, allowNull: false },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      // MySQL gives DECIMAL back as a string, so turn it into a number for the API.
      get() {
        const raw = this.getDataValue('price');
        return raw === null || raw === undefined ? raw : Number(raw);
      },
    },
    stock: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    sku: { type: DataTypes.STRING(32), allowNull: false },
    image: { type: DataTypes.STRING(255), allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    // brand_id, category_id and created_by are added by the relations in models/index.js
  },
  {
    tableName: 'products',
    indexes: [
      { name: 'sku', unique: true, fields: ['sku'] },
      { name: 'idx_products_active', fields: ['is_active'] },
      { name: 'idx_products_name', fields: ['name'] },
      { name: 'idx_products_created_at', fields: ['created_at'] },
    ],
  }
);

// Letters and digits without the look-alikes 0, O, 1 and I.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// First 3 letters/digits of a word, padded with X: "Air Max" -> "AIR"
const firstThree = (text) => String(text).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3).padEnd(3, 'X');

// Unique SKU such as NIK-SHO-AIR-7F3K9Q  ->  BRAND-CATEGORY-NAME-RANDOM
export const generateSku = (brand, category, name) => {
  let random = '';
  for (const byte of randomBytes(6)) random += ALPHABET[byte % ALPHABET.length];
  return `${firstThree(brand)}-${firstThree(category)}-${firstThree(name)}-${random}`;
};

export default Product;
