import express from 'express';
import {
  getEmergencyContacts,
  triggerSOS,
  getEmergencyAlerts,
} from '../controllers/emergencyController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getEmergencyContacts);
router.post('/sos', triggerSOS);
router.get('/alerts', protect, authorize('admin'), getEmergencyAlerts);

export default router;
