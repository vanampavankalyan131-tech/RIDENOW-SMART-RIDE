import express from 'express';
import {
  getOverviewStats,
  getAllUsers,
  toggleUserStatus,
  getAllDrivers,
  verifyDriver,
  getAllRides,
  getAllBookings,
  getAllPayments,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getOverviewStats);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle', toggleUserStatus);
router.get('/drivers', getAllDrivers);
router.put('/drivers/:id/verify', verifyDriver);
router.get('/rides', getAllRides);
router.get('/bookings', getAllBookings);
router.get('/payments', getAllPayments);

export default router;
