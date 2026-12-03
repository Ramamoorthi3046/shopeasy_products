import express from 'express';
import authRoutes from './authRoutes.js';
import productRoutes from './productRoutes.js';
import brandRoutes from './brandRoutes.js';
import categoryRoutes from './categoryRoutes.js';

const router = express.Router();

// Every URL below starts with /api (server.js mounts this file at '/api')
router.get('/health', (req, res) => res.json({ status: true, message: 'ok' }));
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/brands', brandRoutes);
router.use('/categories', categoryRoutes);

export default router;
