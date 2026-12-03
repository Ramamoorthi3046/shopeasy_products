import express from 'express';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../controllers/categoryController.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { validateName } from '../middleware/validate.js';

const router = express.Router();

router.get('/', getCategories);
router.post('/', protect, adminOnly, validateName('Category'), createCategory);
router.put('/:id', protect, adminOnly, validateName('Category'), updateCategory);
router.delete('/:id', protect, adminOnly, deleteCategory);

export default router;
