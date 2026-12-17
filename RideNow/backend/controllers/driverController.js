import Driver from '../models/Driver.js';
import Vehicle from '../models/Vehicle.js';
import Ride from '../models/Ride.js';

export const getDriverProfile = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id })
      .populate('user', 'name email phone')
      .populate('vehicle');

    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found',
      });
    }

    res.json({ success: true, data: driver });
  } catch (error) {
    next(error);
  }
};

export const updateAvailability = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id }).populate('vehicle');
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found' });
    }

    driver.isAvailable =
      typeof req.body.isAvailable === 'boolean'
        ? req.body.isAvailable
        : !driver.isAvailable;

    await driver.save();
    res.json({ success: true, data: driver });
  } catch (error) {
    next(error);
  }
};

export const updateLocation = async (req, res, next) => {
  try {
    const { address, lat, lng, rideId } = req.body;
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found' });
    }

    driver.currentLocation = {
      address: address || driver.currentLocation.address,
      lat: lat ?? driver.currentLocation.lat,
      lng: lng ?? driver.currentLocation.lng,
    };
    await driver.save();

    if (req.io && rideId) {
      const payload = {
        rideId,
        driverId: driver._id,
        location: driver.currentLocation,
      };
      req.io.to(`ride:${rideId}`).emit('driver:location', payload);
      const activeRide = await Ride.findById(rideId).select('customer');
      if (activeRide?.customer) {
        req.io.to(`user:${activeRide.customer}`).emit('driver:location', payload);
      }
    }

    res.json({ success: true, data: driver.currentLocation });
  } catch (error) {
    next(error);
  }
};

export const updateVehicle = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found' });
    }

    const { category, make, model, year, color, plateNumber } = req.body;
    let vehicle = await Vehicle.findOne({ driver: driver._id });

    if (!vehicle) {
      vehicle = await Vehicle.create({
        driver: driver._id,
        category: category || 'mini',
        make: make || 'Maruti Suzuki',
        model: model || 'Baleno',
        year: year || 2024,
        color: color || 'Silver',
        plateNumber: plateNumber || `KA01RN${Math.floor(1000 + Math.random() * 8999)}`,
      });
      driver.vehicle = vehicle._id;
      await driver.save();
    } else {
      if (category) vehicle.category = category;
      if (make) vehicle.make = make;
      if (model) vehicle.model = model;
      if (year) vehicle.year = year;
      if (color) vehicle.color = color;
      if (plateNumber) vehicle.plateNumber = plateNumber;
      vehicle.capacity = category === 'bike' ? 1 : category === 'suv' ? 6 : 4;
      await vehicle.save();
    }

    res.json({ success: true, data: vehicle });
  } catch (error) {
    next(error);
  }
};

export const getDriverStats = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found' });
    }

    const completedRides = await Ride.find({
      driver: driver._id,
      status: 'completed',
    });

    const todayStr = new Date().toISOString().split('T')[0];
    const todayEarnings = completedRides
      .filter((r) => r.updatedAt.toISOString().startsWith(todayStr))
      .reduce((sum, r) => sum + Math.round(r.fare * 0.85), 0);

    res.json({
      success: true,
      data: {
        totalRides: driver.totalRides,
        totalEarnings: driver.totalEarnings,
        todayEarnings,
        rating: driver.rating,
        isAvailable: driver.isAvailable,
        isVerified: driver.isVerified,
      },
    });
  } catch (error) {
    next(error);
  }
};
