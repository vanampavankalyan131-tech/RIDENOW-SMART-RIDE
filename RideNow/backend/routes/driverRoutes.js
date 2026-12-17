import express from 'express';
import {
  getDriverProfile,
  updateAvailability,
  updateLocation,
  updateVehicle,
  getDriverStats,
} from '../controllers/driverController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('driver'));

router.get('/me', getDriverProfile);
router.get('/stats', getDriverStats);
router.put('/availability', updateAvailability);
router.put('/location', updateLocation);
router.put('/vehicle', updateVehicle);

export default router;
