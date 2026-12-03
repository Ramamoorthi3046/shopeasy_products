import Brand from '../models/Brand.js';
import Category from '../models/Category.js';
import { badRequest } from './error.js';

// Each function below checks req.body BEFORE the controller runs.
// If something is wrong it answers 400 with the first message and the full list in "errors".
// If everything is fine it stores the cleaned values back in req.body and calls next().

const fail = (next, errors) => next(badRequest(errors[0].message, errors));

const PRICE = /^(\d{1,8}(\.\d{1,2})?|\.\d{1,2})$/; // 199 or 199.99

// ---------- auth

export const validateSignup = (req, res, next) => {
  const name = String(req.body.name ?? '').trim();
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');

  const errors = [];
  if (name.length < 2 || name.length > 100) errors.push({ field: 'name', message: 'Name must be 2-100 characters' });
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.push({ field: 'email', message: 'Please provide a valid email' });
  if (password.length < 8 || password.length > 72) errors.push({ field: 'password', message: 'Password must be 8-72 characters' });
  else if (!/[a-z]/.test(password)) errors.push({ field: 'password', message: 'Password must contain a lowercase letter' });
  else if (!/[A-Z]/.test(password)) errors.push({ field: 'password', message: 'Password must contain an uppercase letter' });
  else if (!/\d/.test(password)) errors.push({ field: 'password', message: 'Password must contain a number' });
  if (errors.length > 0) return fail(next, errors);

  req.body = { name, email, password };
  next();
};

export const validateLogin = (req, res, next) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');
  if (!email || !password) return next(badRequest('Email and password are required'));

  req.body = { email, password };
  next();
};

// ---------- brands and categories

// Usage: validateName('Brand')  ->  the name must be 2-60 characters
export const validateName = (label) => (req, res, next) => {
  const name = String(req.body.name ?? '').trim();
  if (name.length < 2 || name.length > 60) {
    return fail(next, [{ field: 'name', message: `${label} name must be 2-60 characters` }]);
  }

  req.body.name = name;
  next();
};

// ---------- products

// On create every field is required. On update only the fields that were sent are checked.
const checkProduct = (isCreate) => async (req, res, next) => {
  try {
    const body = req.body;
    const errors = [];
    const sent = (key) => isCreate || body[key] !== undefined;
    const text = (key) => String(body[key] ?? '').trim();

    if (sent('name')) {
      if (text('name').length < 2 || text('name').length > 150) errors.push({ field: 'name', message: 'Name must be 2-150 characters' });
      else body.name = text('name');
    }

    if (sent('description')) {
      if (!text('description')) errors.push({ field: 'description', message: 'Description is required' });
      else body.description = text('description');
    }

    if (sent('price')) {
      if (!PRICE.test(text('price'))) errors.push({ field: 'price', message: 'Price must be a number with at most 2 decimals (e.g. 199.99)' });
      else body.price = text('price');
    }

    // An empty stock field means "not given": 0 on create, unchanged on update
    if (body.stock === undefined || body.stock === '') {
      delete body.stock;
    } else if (!/^\d+$/.test(text('stock')) || Number(text('stock')) > 1000000) {
      errors.push({ field: 'stock', message: 'Stock must be a whole number of 0 or more' });
    } else {
      body.stock = Number(text('stock'));
    }

    if (sent('brand_id')) {
      const id = Number(body.brand_id);
      if (!Number.isInteger(id) || id < 1) errors.push({ field: 'brand_id', message: 'Brand is required' });
      else if (!(await Brand.findByPk(id))) errors.push({ field: 'brand_id', message: 'Brand does not exist' });
      else body.brand_id = id;
    }

    if (sent('category_id')) {
      const id = Number(body.category_id);
      if (!Number.isInteger(id) || id < 1) errors.push({ field: 'category_id', message: 'Category is required' });
      else if (!(await Category.findByPk(id))) errors.push({ field: 'category_id', message: 'Category does not exist' });
      else body.category_id = id;
    }

    if (body.is_active !== undefined) {
      const flag = String(body.is_active).toLowerCase();
      if (!['true', 'false', '1', '0'].includes(flag)) errors.push({ field: 'is_active', message: 'is_active must be true or false' });
      else body.is_active = flag === 'true' || flag === '1';
    }

    // The image was already saved by the upload step, which runs before this one
    if (isCreate && !req.file) errors.push({ field: 'image', message: 'Product image is required' });

    if (errors.length > 0) return fail(next, errors);
    next();
  } catch (err) {
    next(err);
  }
};

export const validateNewProduct = checkProduct(true);
export const validateProductUpdate = checkProduct(false);
