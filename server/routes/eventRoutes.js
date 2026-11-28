import express from 'express';
import {
  getEvents,
  createEvent,
  registerEventAttendee,
  unregisterEventAttendee,
  toggleEventRegistration,
  getEventAttendees,
} from '../controllers/eventController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getEvents);
router.post('/', protect, authorize('admin'), createEvent);
router.post('/:id/register', protect, registerEventAttendee);
router.delete('/:id/register', protect, unregisterEventAttendee);
router.post('/:id/unregister', protect, unregisterEventAttendee);
router.patch('/:id/toggle-registration', protect, authorize('admin'), toggleEventRegistration);
router.get('/:id/attendees', protect, authorize('admin'), getEventAttendees);

export default router;
