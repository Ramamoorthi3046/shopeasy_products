import express from 'express';
import { getBrands, createBrand, updateBrand, deleteBrand } from '../controllers/brandController.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { validateName } from '../middleware/validate.js';

const router = express.Router();

router.get('/', getBrands);
router.post('/', protect, adminOnly, validateName('Brand'), createBrand);
router.put('/:id', protect, adminOnly, validateName('Brand'), updateBrand);
router.delete('/:id', protect, adminOnly, deleteBrand);

export default router;
