import { createBrand, deleteBrand, updateBrand } from '../../hooks/brandapihooks.jsx';
import LookupManager from './LookupManager.jsx';

const api = { create: createBrand, update: updateBrand, remove: deleteBrand };

export default function BrandManager({ brands, setBrands }) {
  return <LookupManager label="Brand" items={brands} setItems={setBrands} api={api} />;
}
