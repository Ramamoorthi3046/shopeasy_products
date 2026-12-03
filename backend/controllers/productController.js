import { Op, fn, col } from 'sequelize';
import Brand from '../models/Brand.js';
import Category from '../models/Category.js';
import Product, { generateSku } from '../models/Product.js';
import { notFound } from '../middleware/error.js';
import { removeImage, toImagePath } from '../middleware/upload.js';

// Every product comes back together with its brand and category (one query)
const include = [
  { model: Brand, as: 'brand', attributes: ['id', 'name'] },
  { model: Category, as: 'category', attributes: ['id', 'name'] },
];

// The client picks a key, never a column name
const sortOrders = {
  newest: [['createdAt', 'DESC'], ['id', 'DESC']],
  'price-asc': [['price', 'ASC'], ['id', 'DESC']],
  'price-desc': [['price', 'DESC'], ['id', 'DESC']],
  name: [['name', 'ASC'], ['id', 'ASC']],
};

// "12" -> 12, anything else (empty, "abc") -> null
const toNumber = (value) => (value === undefined || value === '' || Number.isNaN(Number(value)) ? null : Number(value));

// GET /api/products?search=&brand=&category=&minPrice=&maxPrice=&sort=&page=&limit=&status=
export const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(toNumber(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(toNumber(req.query.limit) || 12, 1), 50);
    const isAdmin = req.user?.role === 'admin';

    const where = {};

    // Customers only see active products. Admins can ask for active, inactive or all.
    const status = isAdmin ? req.query.status || 'active' : 'active';
    if (status === 'active') where.is_active = true;
    if (status === 'inactive') where.is_active = false;

    // Search by name or SKU
    const search = String(req.query.search || '').trim();
    if (search) {
      const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      where[Op.or] = [{ name: { [Op.like]: pattern } }, { sku: { [Op.like]: pattern } }];
    }

    if (toNumber(req.query.brand)) where.brand_id = toNumber(req.query.brand);
    if (toNumber(req.query.category)) where.category_id = toNumber(req.query.category);

    const minPrice = toNumber(req.query.minPrice);
    const maxPrice = toNumber(req.query.maxPrice);
    if (minPrice !== null && maxPrice !== null) where.price = { [Op.between]: [minPrice, maxPrice] };
    else if (minPrice !== null) where.price = { [Op.gte]: minPrice };
    else if (maxPrice !== null) where.price = { [Op.lte]: maxPrice };

    const { rows, count } = await Product.findAndCountAll({
      where,
      include,
      order: sortOrders[req.query.sort] || sortOrders.newest,
      limit,
      offset: (page - 1) * limit,
    });

    res.json({
      status: true,
      message: 'Products found',
      data: { items: rows, page, pages: Math.max(Math.ceil(count / limit), 1), total: count },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/facets
// Brands and categories with how many active products each has, plus the lowest and highest price (for the storefront sidebar)
export const getFacets = async (req, res, next) => {
  try {
    const active = { is_active: true };
    const brands = await Brand.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] });
    const categories = await Category.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] });
    const brandCounts = await Product.count({ where: active, group: ['brand_id'] });
    const categoryCounts = await Product.count({ where: active, group: ['category_id'] });
    const prices = await Product.findOne({
      where: active,
      attributes: [[fn('MIN', col('price')), 'min'], [fn('MAX', col('price')), 'max']],
      raw: true,
    });

    // Adds a "count" to each row: [{ brand_id: 2, count: 3 }] -> { id, name, count: 3 }
    const withCounts = (rows, counts, key) =>
      rows.map((row) => ({
        id: row.id,
        name: row.name,
        count: counts.find((c) => c[key] === row.id)?.count || 0,
      }));

    res.json({
      status: true,
      message: 'Product facets',
      data: {
        brands: withCounts(brands, brandCounts, 'brand_id'),
        categories: withCounts(categories, categoryCounts, 'category_id'),
        price: { min: Number(prices?.min) || 0, max: Number(prices?.max) || 0 },
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/:id
export const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id, { include });
    // Inactive products look missing to everyone except admins
    if (!product || (!product.is_active && req.user?.role !== 'admin')) return next(notFound('Product'));

    res.json({ status: true, message: 'Product found', data: product });
  } catch (err) {
    next(err);
  }
};

// POST /api/products  (admin, form-data, image in the field "imageFile")
// The fields and the image were already checked in the route (validateNewProduct)
export const createProduct = async (req, res, next) => {
  try {
    const brand = await Brand.findByPk(req.body.brand_id);
    const category = await Category.findByPk(req.body.category_id);

    // The SKU is random. If it ever clashes with an existing one (unique index), try a new one.
    let product = null;
    for (let attempt = 1; !product; attempt += 1) {
      try {
        product = await Product.create({
          name: req.body.name,
          description: req.body.description,
          price: req.body.price,
          stock: req.body.stock ?? 0,
          is_active: req.body.is_active,
          brand_id: brand.id,
          category_id: category.id,
          sku: generateSku(brand.name, category.name, req.body.name),
          image: toImagePath(req.file),
          created_by: req.user.id,
        });
      } catch (err) {
        const skuTaken = err.name === 'SequelizeUniqueConstraintError' && 'sku' in (err.fields || {});
        if (!skuTaken || attempt >= 5) throw err;
      }
    }

    const created = await Product.findByPk(product.id, { include });
    res.status(201).json({ status: true, message: 'Product created successfully', data: created });
  } catch (err) {
    next(err);
  }
};

// PUT or PATCH /api/products/:id  (admin, every field optional, the SKU never changes)
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return next(notFound('Product'));

    // Only the fields that were sent (and already checked in the route) are changed
    const values = {};
    ['name', 'description', 'price', 'stock', 'is_active', 'brand_id', 'category_id'].forEach((key) => {
      if (req.body[key] !== undefined) values[key] = req.body[key];
    });

    const oldImage = product.image;
    if (req.file) values.image = toImagePath(req.file);

    await product.update(values);
    // The database is updated, so the old image file can go
    if (req.file) await removeImage(oldImage);

    const updated = await Product.findByPk(product.id, { include });
    res.json({ status: true, message: 'Product updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/products/:id  (admin)
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return next(notFound('Product'));

    await product.destroy();
    await removeImage(product.image);
    res.json({ status: true, message: 'Product deleted successfully' });
  } catch (err) {
    next(err);
  }
};
