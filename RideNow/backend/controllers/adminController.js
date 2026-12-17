import User from '../models/User.js';
import Driver from '../models/Driver.js';
import Ride from '../models/Ride.js';
import Bus from '../models/Bus.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';

export const getOverviewStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalDrivers,
      verifiedDrivers,
      totalRides,
      activeRides,
      totalBuses,
      totalBusBookings,
      paidPayments,
    ] = await Promise.all([
      User.countDocuments(),
      Driver.countDocuments(),
      Driver.countDocuments({ isVerified: true }),
      Ride.countDocuments(),
      Ride.countDocuments({
        status: { $in: ['requested', 'accepted', 'arriving', 'in_progress'] },
      }),
      Bus.countDocuments({ isActive: true }),
      Booking.countDocuments({ status: 'confirmed' }),
      Payment.find({ status: 'paid' }),
    ]);

    const totalRevenue = paidPayments
      .filter((p) => p.bookingType !== 'wallet_topup')
      .reduce((sum, p) => sum + p.amount, 0);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalDrivers,
        verifiedDrivers,
        totalRides,
        activeRides,
        totalBuses,
        totalBusBookings,
        totalRevenue,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate your own admin account',
      });
    }
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const getAllDrivers = async (req, res, next) => {
  try {
    const drivers = await Driver.find()
      .populate('user', 'name email phone isActive')
      .populate('vehicle')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: drivers });
  } catch (error) {
    next(error);
  }
};

export const verifyDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('vehicle');

    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    driver.isVerified =
      typeof req.body.isVerified === 'boolean'
        ? req.body.isVerified
        : !driver.isVerified;
    await driver.save();

    res.json({ success: true, data: driver });
  } catch (error) {
    next(error);
  }
};

export const getAllRides = async (req, res, next) => {
  try {
    const rides = await Ride.find()
      .populate('customer', 'name email phone')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' },
      })
      .populate('vehicle')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ success: true, data: rides });
  } catch (error) {
    next(error);
  }
};

export const getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email')
      .populate('bus')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ success: true, data: bookings });
  } catch (error) {
    next(error);
  }
};

export const getAllPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
};
