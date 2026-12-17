import express from 'express';
import {
  searchBuses,
  getBusById,
  getBookedSeats,
  bookBusSeats,
  getMyBookings,
  cancelBusBooking,
  createBus,
} from '../controllers/busController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', searchBuses);
router.get('/bookings/my', protect, getMyBookings);
router.post('/book', protect, bookBusSeats);
router.put('/bookings/:id/cancel', protect, cancelBusBooking);
router.post('/', protect, authorize('admin'), createBus);
router.get('/:id/seats', getBookedSeats);
router.get('/:id', getBusById);

export default router;
