import express from 'express';
import {
  createOrder,
  getUserOrders,
  getVendorOrders,
  getAllOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createOrder);
router.get('/', protect, authorize('admin'), getAllOrders);
router.get('/user/:email', protect, getUserOrders);
router.get('/vendor/:storeName', protect, authorize('vendor', 'admin'), getVendorOrders);
router.patch('/:id/status', protect, authorize('citizen', 'vendor', 'admin'), updateOrderStatus);
router.put('/:id/status', protect, authorize('citizen', 'vendor', 'admin'), updateOrderStatus);

export default router;
