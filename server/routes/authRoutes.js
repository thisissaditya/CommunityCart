import express from 'express';
import {
  register,
  login,
  getCurrentUser,
  getDemoAccounts,
  updateProfile,
  changePassword,
  getPanchayatRequests,
  updatePanchayatRequestStatus,
} from '../controllers/authController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getCurrentUser);
router.patch('/profile', protect, updateProfile);
router.patch('/change-password', protect, changePassword);

// Sarpanch administration
router.get('/panchayat-requests', protect, authorize('admin'), getPanchayatRequests);
router.patch('/panchayat-requests/:id', protect, authorize('admin'), updatePanchayatRequestStatus);

router.get('/demo-accounts', getDemoAccounts);

export default router;
