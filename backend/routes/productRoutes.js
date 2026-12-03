import express from 'express';
import { getProducts, getFacets, getProduct, createProduct, updateProduct, deleteProduct } from '../controllers/productController.js';
import { protect, adminOnly, optionalAuth } from '../middleware/auth.js';
import uploadImage, { checkImage } from '../middleware/upload.js';
import { validateNewProduct, validateProductUpdate } from '../middleware/validate.js';

const router = express.Router();

// Steps run left to right:  login -> admin -> save the image -> check the image -> validate the fields -> controller
router.get('/', optionalAuth, getProducts);
router.get('/facets', getFacets); // keep this above '/:id', otherwise "facets" is read as an id
router.get('/:id', optionalAuth, getProduct);
router.post('/', protect, adminOnly, uploadImage.single('imageFile'), checkImage, validateNewProduct, createProduct);
router.put('/:id', protect, adminOnly, uploadImage.single('imageFile'), checkImage, validateProductUpdate, updateProduct);
router.patch('/:id', protect, adminOnly, uploadImage.single('imageFile'), checkImage, validateProductUpdate, updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

export default router;
