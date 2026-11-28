import express from 'express';
import {
  getComplaints,
  createComplaint,
  updateComplaintStatus,
} from '../controllers/complaintController.js';
import { protect, optionalAuth, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getComplaints);
router.post('/', optionalAuth, createComplaint);
router.patch('/:id', protect, authorize('admin'), updateComplaintStatus);

export default router;
