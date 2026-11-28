import express from 'express';
import {
  getStores,
  getStoreById,
  getProducts,
  getSearchSuggestions,
  createProduct,
  bulkCreateProducts,
  toggleProductStock,
  updateProduct,
  deleteProduct,
} from '../controllers/storeController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getStores);
router.get('/search/suggestions', getSearchSuggestions);
router.get('/products', getProducts);
router.post('/products', protect, authorize('vendor', 'admin'), createProduct);
router.post('/products/bulk', protect, authorize('vendor', 'admin'), bulkCreateProducts);
router.patch('/products/:id/toggle-stock', protect, authorize('vendor', 'admin'), toggleProductStock);
router.patch('/products/:id', protect, authorize('vendor', 'admin'), updateProduct);
router.delete('/products/:id', protect, authorize('vendor', 'admin'), deleteProduct);
router.get('/:id', getStoreById);

export default router;
