import { createCategory, deleteCategory, updateCategory } from '../../hooks/categoryapihooks.jsx';
import LookupManager from './LookupManager.jsx';

const api = { create: createCategory, update: updateCategory, remove: deleteCategory };

export default function CategoryManager({ categories, setCategories }) {
  return <LookupManager label="Category" items={categories} setItems={setCategories} api={api} />;
}
