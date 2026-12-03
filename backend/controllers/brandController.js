import Brand from '../models/Brand.js';
import Product from '../models/Product.js';
import { conflict, notFound } from '../middleware/error.js';

// GET /api/brands
export const getBrands = async (req, res, next) => {
  try {
    const brands = await Brand.findAll({ order: [['name', 'ASC']] });
    res.json({ status: true, message: 'Brand list', data: brands });
  } catch (err) {
    next(err);
  }
};

// POST /api/brands  (admin)
export const createBrand = async (req, res, next) => {
  try {
    const { name } = req.body; // already checked by validateName in the route

    const brand = await Brand.create({ name });
    res.status(201).json({ status: true, message: 'Brand created', data: brand });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') return next(conflict(`A brand named "${req.body.name}" already exists`));
    next(err);
  }
};

// PUT /api/brands/:id  (admin)
export const updateBrand = async (req, res, next) => {
  try {
    const { name } = req.body; // already checked by validateName in the route

    const brand = await Brand.findByPk(req.params.id);
    if (!brand) return next(notFound('Brand'));

    await brand.update({ name });
    res.json({ status: true, message: 'Brand updated', data: brand });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') return next(conflict(`A brand named "${req.body.name}" already exists`));
    next(err);
  }
};

// DELETE /api/brands/:id  (admin, blocked while products use the brand)
export const deleteBrand = async (req, res, next) => {
  try {
    const brand = await Brand.findByPk(req.params.id);
    if (!brand) return next(notFound('Brand'));

    const inUse = await Product.count({ where: { brand_id: brand.id } });
    if (inUse > 0) {
      return next(conflict(`Cannot delete brand "${brand.name}": ${inUse} product${inUse === 1 ? ' is' : 's are'} still using it`));
    }

    await brand.destroy();
    res.json({ status: true, message: 'Brand deleted' });
  } catch (err) {
    next(err);
  }
};
