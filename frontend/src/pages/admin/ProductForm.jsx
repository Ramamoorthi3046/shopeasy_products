import { useEffect, useState } from 'react';
import { getErrorMessage, getFieldErrors } from '../../api/axios.js';
import { postProduct, putProduct } from '../../hooks/productapihooks.jsx';
import { productValidation } from '../../constants/validations.js';
import ImageUploader from '../../components/ImageUploader.jsx';
import QuickAdd from './QuickAdd.jsx';

const EMPTY = { name: '', description: '', price: '', stock: '', brand_id: '', category_id: '', is_active: true };

const toForm = (product) => ({
  name: product.name,
  description: product.description,
  price: String(product.price),
  stock: String(product.stock),
  brand_id: String(product.brand_id),
  category_id: String(product.category_id),
  is_active: product.is_active,
});

function Field({ label, error, children }) {
  return (
    <label>
      {label}
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

// One form for both modes: pass `product` to edit, omit it to create.
export default function ProductForm({ product, brands, categories, onAddBrand, onAddCategory, onSaved, onCancel }) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);

  useEffect(() => {
    setForm(product ? toForm(product) : EMPTY);
    setFile(null);
    setUploaderKey((key) => key + 1);
    setErrors({});
    setFormError('');
  }, [product]);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };
  const handleChange = (e) => set(e.target.name, e.target.value);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const found = productValidation(form);
    if (!isEdit && !file) found.image = 'Product image is required';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body = new FormData();
    Object.entries({ ...form, stock: form.stock === '' ? '0' : form.stock }).forEach(([key, value]) =>
      body.append(key, String(value).trim())
    );
    if (file) body.append('imageFile', file);

    setSubmitting(true);
    try {
      const saved = isEdit ? await putProduct(product.id, body) : await postProduct(body);
      onSaved(saved, isEdit);
      if (!isEdit) {
        setForm(EMPTY);
        setFile(null);
        setUploaderKey((key) => key + 1);
      }
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form-card admin-form" onSubmit={handleSubmit} noValidate>
      <div className="form-title">
        <h2>{isEdit ? 'Edit product' : 'New product'}</h2>
        <p className="muted">
          {isEdit ? <>SKU <code>{product.sku}</code> is fixed and cannot be changed.</> : 'A unique SKU is generated automatically when you save.'}
        </p>
      </div>
      {formError && <div className="alert" role="alert">{formError}</div>}

      <Field label="Product name" error={errors.name}>
        <input name="name" value={form.name} onChange={handleChange} maxLength={150} />
      </Field>

      <div className="row">
        <div className="field-group">
          <Field label="Brand" error={errors.brand_id}>
            <select name="brand_id" value={form.brand_id} onChange={handleChange}>
              <option value="">Select a brand</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
          <QuickAdd label="Brand" onAdd={onAddBrand} onAdded={(created) => set('brand_id', String(created.id))} />
        </div>
        <div className="field-group">
          <Field label="Category" error={errors.category_id}>
            <select name="category_id" value={form.category_id} onChange={handleChange}>
              <option value="">Select a category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <QuickAdd label="Category" onAdd={onAddCategory} onAdded={(created) => set('category_id', String(created.id))} />
        </div>
      </div>

      <div className="row">
        <Field label="Price (₹)" error={errors.price}>
          <input type="number" min="0" step="0.01" inputMode="decimal" name="price" value={form.price} onChange={handleChange} />
        </Field>
        <Field label="Stock" error={errors.stock}>
          <input type="number" min="0" step="1" inputMode="numeric" name="stock" value={form.stock} onChange={handleChange} placeholder="0" />
        </Field>
      </div>

      <Field label="Description" error={errors.description}>
        <textarea name="description" rows="4" value={form.description} onChange={handleChange} />
      </Field>

      <label className="checkbox">
        <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
        Active (visible in the storefront)
      </label>

      <ImageUploader
        key={uploaderKey}
        file={file}
        onChange={(next) => {
          setFile(next);
          setErrors((prev) => ({ ...prev, image: undefined }));
        }}
        currentImage={product?.image}
        error={errors.image || errors.imageFile}
      />

      <div className="form-actions">
        <button className="btn" disabled={submitting}>
          {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create product'}
        </button>
        {isEdit && <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
