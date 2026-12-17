import Ride from '../models/Ride.js';
import Driver from '../models/Driver.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import {
  VEHICLE_RATES,
  calculateFareBreakdown,
  getSurgeMultiplier,
} from '../utils/fareCalculator.js';

const OTP_VALIDITY_MS = 30 * 1000;

const createOtpPayload = () => ({
  otp: String(Math.floor(1000 + Math.random() * 9000)),
  otpExpiresAt: new Date(Date.now() + OTP_VALIDITY_MS),
});

export const getAvailableDrivers = async (req, res, next) => {
  try {
    const { category } = req.query;
    const drivers = await Driver.find({ isVerified: true, isAvailable: true })
      .populate('user', 'name phone')
      .populate('vehicle')
      .sort({ rating: -1 });

    const filtered = category
      ? drivers.filter((d) => d.vehicle?.category === category)
      : drivers;

    res.json({ success: true, data: filtered });
  } catch (error) {
    next(error);
  }
};

export const estimateRideFares = async (req, res, next) => {
  try {
    const { pickup, dropoff } = req.body;
    if (!pickup?.address || !dropoff?.address) {
      return res.status(400).json({
        success: false,
        message: 'Pickup and drop-off addresses are required',
      });
    }

    const surgeMultiplier = getSurgeMultiplier();
    const options = Object.keys(VEHICLE_RATES).map((category) =>
      calculateFareBreakdown(pickup, dropoff, category, surgeMultiplier)
    );

    res.json({
      success: true,
      data: {
        pickup,
        dropoff,
        surgeMultiplier,
        options,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const requestRide = async (req, res, next) => {
  try {
    const {
      pickup,
      dropoff,
      vehicleCategory = 'mini',
      paymentMethod = 'wallet',
    } = req.body;

    if (!pickup?.address || !dropoff?.address) {
      return res.status(400).json({
        success: false,
        message: 'Pickup and drop-off addresses are required',
      });
    }

    // Check if customer already has an active ride
    const activeRide = await Ride.findOne({
      customer: req.user._id,
      status: { $in: ['requested', 'accepted', 'arriving', 'in_progress'] },
    });

    if (activeRide) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active ride in progress',
      });
    }

    const estimate = calculateFareBreakdown(pickup, dropoff, vehicleCategory);

    if (paymentMethod === 'wallet' && req.user.walletBalance < estimate.fare) {
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance (₹${req.user.walletBalance}). Estimated fare is ₹${estimate.fare}. Please top up or select UPI/Card/Cash.`,
      });
    }

    const ride = await Ride.create({
      customer: req.user._id,
      vehicleCategory,
      pickup,
      dropoff,
      distanceKm: estimate.distanceKm,
      durationMin: estimate.durationMin,
      fare: estimate.fare,
      surgeMultiplier: estimate.surgeMultiplier,
      paymentMethod,
      status: 'requested',
      ...createOtpPayload(),
    });

    const populatedRide = await Ride.findById(ride._id).populate(
      'customer',
      'name phone email'
    );

    // Broadcast to all online drivers
    if (req.io) {
      req.io.to('drivers_pool').emit('ride:new', populatedRide);
    }

    res.status(201).json({
      success: true,
      data: populatedRide,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyRides = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'driver'
        ? { driver: (await Driver.findOne({ user: req.user._id }))?._id }
        : { customer: req.user._id };

    const rides = await Ride.find(query)
      .populate('customer', 'name phone email')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' },
      })
      .populate('vehicle')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: rides });
  } catch (error) {
    next(error);
  }
};

export const getAvailableRides = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id }).populate('vehicle');
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found',
      });
    }

    const rides = await Ride.find({ status: 'requested' })
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: rides });
  } catch (error) {
    next(error);
  }
};

export const acceptRide = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id }).populate('vehicle');
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found' });
    }

    if (!driver.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Your driver account is pending verification by Admin',
      });
    }

    // Ensure driver doesn't already have an active ride
    const busyRide = await Ride.findOne({
      driver: driver._id,
      status: { $in: ['accepted', 'arriving', 'in_progress'] },
    });

    if (busyRide) {
      return res.status(400).json({
        success: false,
        message: 'Complete or cancel your current active ride before accepting another',
      });
    }

    const ride = await Ride.findOneAndUpdate(
      { _id: req.params.id, status: 'requested' },
      {
        driver: driver._id,
        vehicle: driver.vehicle?._id || null,
        status: 'accepted',
        ...createOtpPayload(),
      },
      { new: true }
    )
      .populate('customer', 'name phone email')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' },
      })
      .populate('vehicle');

    if (!ride) {
      return res.status(400).json({
        success: false,
        message: 'Ride is no longer available or already accepted',
      });
    }

    if (req.io) {
      req.io.to(`user:${ride.customer._id}`).emit('ride:accepted', ride);
      req.io.to(`ride:${ride._id}`).emit('ride:status', ride);
      req.io.to('drivers_pool').emit('ride:taken', { rideId: ride._id });
    }

    res.json({ success: true, data: ride });
  } catch (error) {
    next(error);
  }
};

export const updateRideStatus = async (req, res, next) => {
  try {
    const { status, otp } = req.body;
    const validTransitions = {
      accepted: ['arriving', 'in_progress'],
      arriving: ['in_progress'],
      in_progress: ['completed'],
    };

    const driver = await Driver.findOne({ user: req.user._id });
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    if (!driver || String(ride.driver) !== String(driver._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not assigned to this ride',
      });
    }

    const allowed = validTransitions[ride.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition ride from '${ride.status}' to '${status}'`,
      });
    }

    if (status === 'in_progress') {
      if (!otp) {
        return res.status(400).json({
          success: false,
          message: 'Pickup OTP is required to start the trip.',
        });
      }
      if (String(otp).trim() !== ride.otp) {
        return res.status(400).json({
          success: false,
          message: 'Invalid pickup OTP. Ask the customer for their 4-digit PIN.',
        });
      }
      if (!ride.otpExpiresAt || Date.now() > new Date(ride.otpExpiresAt).getTime()) {
        return res.status(400).json({
          success: false,
          message: 'Pickup OTP expired (30s validity). Ask the customer to generate a new PIN.',
        });
      }
    }

    ride.status = status;

    if (status === 'completed') {
      ride.paymentStatus = 'paid';
      driver.totalRides += 1;
      driver.totalEarnings += Math.round(ride.fare * 0.85);
      await driver.save();

      if (ride.paymentMethod === 'wallet') {
        const customerUser = await User.findById(ride.customer);
        if (customerUser) {
          customerUser.walletBalance = Math.max(
            0,
            Number((customerUser.walletBalance - ride.fare).toFixed(2))
          );
          await customerUser.save();
        }
      }

      await Payment.create({
        user: ride.customer,
        bookingType: 'ride',
        ride: ride._id,
        amount: ride.fare,
        method: ride.paymentMethod,
        status: 'paid',
        description: `Ride: ${ride.pickup.address} → ${ride.dropoff.address}`,
      });
    }

    await ride.save();

    const populated = await Ride.findById(ride._id)
      .populate('customer', 'name phone email')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' },
      })
      .populate('vehicle');

    if (req.io) {
      req.io.to(`user:${ride.customer}`).emit('ride:status', populated);
      req.io.to(`ride:${ride._id}`).emit('ride:status', populated);
      if (ride.driver) {
        req.io.to(`driver:${ride.driver}`).emit('ride:status', populated);
      }
    }

    res.json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

export const refreshRideOtp = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    if (String(ride.customer) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only the customer can refresh the pickup OTP',
      });
    }

    if (!['requested', 'accepted', 'arriving'].includes(ride.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot refresh OTP when ride is ${ride.status}`,
      });
    }

    const { otp, otpExpiresAt } = createOtpPayload();
    ride.otp = otp;
    ride.otpExpiresAt = otpExpiresAt;
    await ride.save();

    const populated = await Ride.findById(ride._id)
      .populate('customer', 'name phone email')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' },
      })
      .populate('vehicle');

    if (req.io) {
      req.io.to(`user:${ride.customer}`).emit('ride:status', populated);
      req.io.to(`ride:${ride._id}`).emit('ride:status', populated);
      if (ride.driver) {
        req.io.to(`driver:${ride.driver}`).emit('ride:status', populated);
      }
    }

    res.json({
      success: true,
      data: populated,
      message: 'New 4-digit OTP generated (valid for 30 seconds).',
    });
  } catch (error) {
    next(error);
  }
};

export const updateRideDestination = async (req, res, next) => {
  try {
    const { dropoff } = req.body;
    if (!dropoff?.address) {
      return res.status(400).json({
        success: false,
        message: 'New destination address is required',
      });
    }

    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    if (String(ride.customer) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only the customer can update destination',
      });
    }

    if (!['requested', 'accepted', 'arriving', 'in_progress'].includes(ride.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change destination when ride is ${ride.status}`,
      });
    }

    const estimate = calculateFareBreakdown(
      ride.pickup,
      dropoff,
      ride.vehicleCategory,
      ride.surgeMultiplier || 1
    );

    ride.dropoff = dropoff;
    ride.distanceKm = estimate.distanceKm;
    ride.durationMin = estimate.durationMin;
    ride.fare = estimate.fare;
    await ride.save();

    const populated = await Ride.findById(ride._id)
      .populate('customer', 'name phone email')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' },
      })
      .populate('vehicle');

    if (req.io) {
      req.io.to(`user:${ride.customer}`).emit('ride:status', populated);
      req.io.to(`ride:${ride._id}`).emit('ride:status', populated);
      if (ride.driver) {
        req.io.to(`driver:${ride.driver}`).emit('ride:status', populated);
      }
    }

    res.json({
      success: true,
      data: populated,
      message: `Destination updated to ${dropoff.address} (₹${estimate.fare}).`,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelRide = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    if (['completed', 'cancelled'].includes(ride.status)) {
      return res.status(400).json({
        success: false,
        message: `Ride is already ${ride.status}`,
      });
    }

    const driver =
      req.user.role === 'driver'
        ? await Driver.findOne({ user: req.user._id })
        : null;

    const isCustomer = String(ride.customer) === String(req.user._id);
    const isAssignedDriver =
      driver && ride.driver && String(ride.driver) === String(driver._id);

    if (!isCustomer && !isAssignedDriver && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this ride',
      });
    }

    ride.status = 'cancelled';
    ride.cancelledBy = req.user.role;
    await ride.save();

    const populated = await Ride.findById(ride._id)
      .populate('customer', 'name phone email')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' },
      })
      .populate('vehicle');

    if (req.io) {
      req.io.to(`user:${ride.customer}`).emit('ride:status', populated);
      req.io.to(`ride:${ride._id}`).emit('ride:status', populated);
      req.io.to('drivers_pool').emit('ride:taken', { rideId: ride._id });
    }

    res.json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

export const rateRide = async (req, res, next) => {
  try {
    const { rating, feedback } = req.body;
    const numericRating = Number(rating);

    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5',
      });
    }

    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    if (String(ride.customer) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (ride.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'You can only rate completed rides',
      });
    }

    ride.rating = numericRating;
    ride.feedback = feedback || '';
    await ride.save();

    // Update driver's rolling average rating
    if (ride.driver) {
      const ratedRides = await Ride.find({
        driver: ride.driver,
        rating: { $exists: true, $ne: null },
      });
      if (ratedRides.length > 0) {
        const avg =
          ratedRides.reduce((sum, r) => sum + r.rating, 0) / ratedRides.length;
        await Driver.findByIdAndUpdate(ride.driver, {
          rating: Number(avg.toFixed(2)),
        });
      }
    }

    res.json({ success: true, data: ride });
  } catch (error) {
    next(error);
  }
};
