import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { conflict, notFound } from '../middleware/error.js';

// GET /api/categories
export const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({ order: [['name', 'ASC']] });
    res.json({ status: true, message: 'Category list', data: categories });
  } catch (err) {
    next(err);
  }
};

// POST /api/categories  (admin)
export const createCategory = async (req, res, next) => {
  try {
    const { name } = req.body; // already checked by validateName in the route

    const category = await Category.create({ name });
    res.status(201).json({ status: true, message: 'Category created', data: category });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') return next(conflict(`A category named "${req.body.name}" already exists`));
    next(err);
  }
};

// PUT /api/categories/:id  (admin)
export const updateCategory = async (req, res, next) => {
  try {
    const { name } = req.body; // already checked by validateName in the route

    const category = await Category.findByPk(req.params.id);
    if (!category) return next(notFound('Category'));

    await category.update({ name });
    res.json({ status: true, message: 'Category updated', data: category });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') return next(conflict(`A category named "${req.body.name}" already exists`));
    next(err);
  }
};

// DELETE /api/categories/:id  (admin, blocked while products use the category)
export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) return next(notFound('Category'));

    const inUse = await Product.count({ where: { category_id: category.id } });
    if (inUse > 0) {
      return next(conflict(`Cannot delete category "${category.name}": ${inUse} product${inUse === 1 ? ' is' : 's are'} still using it`));
    }

    await category.destroy();
    res.json({ status: true, message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
};
