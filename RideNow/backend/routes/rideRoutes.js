import express from 'express';
import {
  getAvailableDrivers,
  estimateRideFares,
  requestRide,
  getMyRides,
  getAvailableRides,
  acceptRide,
  updateRideStatus,
  refreshRideOtp,
  updateRideDestination,
  cancelRide,
  rateRide,
} from '../controllers/rideController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/drivers', protect, getAvailableDrivers);
router.post('/estimate', estimateRideFares);
router.post('/', protect, requestRide);
router.get('/my', protect, getMyRides);
router.get('/available', protect, authorize('driver'), getAvailableRides);
router.put('/:id/accept', protect, authorize('driver'), acceptRide);
router.put('/:id/status', protect, authorize('driver'), updateRideStatus);
router.put('/:id/otp', protect, refreshRideOtp);
router.put('/:id/destination', protect, updateRideDestination);
router.put('/:id/cancel', protect, cancelRide);
router.put('/:id/rate', protect, rateRide);

export default router;
