import sequelize from '../config/db.js';
import User from './User.js';
import Brand from './Brand.js';
import Category from './Category.js';
import Product from './Product.js';

// Relations. Each one adds a column to the products table.
// A brand or category that still has products cannot be deleted (RESTRICT).
const brandKey = { foreignKey: { name: 'brand_id', allowNull: false }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' };
const categoryKey = { foreignKey: { name: 'category_id', allowNull: false }, onDelete: 'RESTRICT', onUpdate: 'CASCADE' };
const creatorKey = { foreignKey: { name: 'created_by', allowNull: true }, onDelete: 'SET NULL', onUpdate: 'CASCADE' };

Brand.hasMany(Product, { ...brandKey, as: 'products' });
Product.belongsTo(Brand, { ...brandKey, as: 'brand' });

Category.hasMany(Product, { ...categoryKey, as: 'products' });
Product.belongsTo(Category, { ...categoryKey, as: 'category' });

User.hasMany(Product, { ...creatorKey, as: 'products' });
Product.belongsTo(User, { ...creatorKey, as: 'creator' });

export { sequelize, User, Brand, Category, Product };
