import User from '../models/User.js';
import Driver from '../models/Driver.js';
import Vehicle from '../models/Vehicle.js';
import Payment from '../models/Payment.js';
import generateToken from '../utils/generateToken.js';

export const registerUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role = 'customer',
      licenseNumber,
      vehicleCategory = 'mini',
      vehicleMake = 'Maruti Suzuki',
      vehicleModel = 'Swift',
      plateNumber,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
      });
    }

    // Prevent public registration of admin role unless explicitly allowed in demo
    const assignedRole = ['customer', 'driver'].includes(role) ? role : 'customer';

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    if (assignedRole === 'driver' && (!licenseNumber || !plateNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Driver license number and vehicle plate number are required for driver registration',
      });
    }

    const user = await User.create({
      name,
      email,
      phone: phone || '+91 98765 43210',
      password,
      role: assignedRole,
    });

    let driverProfile = null;
    if (assignedRole === 'driver') {
      driverProfile = await Driver.create({
        user: user._id,
        licenseNumber,
        isVerified: true, // Auto-verified for instant demo onboarding; admin can toggle
        isAvailable: true,
      });

      const vehicle = await Vehicle.create({
        driver: driverProfile._id,
        category: vehicleCategory,
        make: vehicleMake,
        model: vehicleModel,
        plateNumber,
        capacity: vehicleCategory === 'bike' ? 1 : vehicleCategory === 'suv' ? 6 : 4,
      });

      driverProfile.vehicle = vehicle._id;
      await driverProfile.save();
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        walletBalance: user.walletBalance,
        savedLocations: user.savedLocations,
        driverProfile,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Please contact support.',
      });
    }

    let driverProfile = null;
    if (user.role === 'driver') {
      driverProfile = await Driver.findOne({ user: user._id }).populate('vehicle');
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        walletBalance: user.walletBalance,
        savedLocations: user.savedLocations,
        driverProfile,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    let driverProfile = null;
    if (user.role === 'driver') {
      driverProfile = await Driver.findOne({ user: user._id }).populate('vehicle');
    }

    res.json({
      success: true,
      data: {
        ...user.toObject(),
        driverProfile,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, savedLocations } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (Array.isArray(savedLocations)) user.savedLocations = savedLocations;

    await user.save();
    const updated = user.toObject();
    delete updated.password;

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const topupWallet = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    const method = req.body.method || 'upi';

    if (!amount || amount <= 0 || amount > 50000) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid top-up amount between ₹1 and ₹50,000',
      });
    }

    const user = await User.findById(req.user._id);
    user.walletBalance = Number((user.walletBalance + amount).toFixed(2));
    await user.save();

    await Payment.create({
      user: user._id,
      bookingType: 'wallet_topup',
      amount,
      method,
      status: 'paid',
      description: `RideNow Wallet Top-up via ${method.toUpperCase()}`,
    });

    res.json({
      success: true,
      data: { walletBalance: user.walletBalance },
      message: `₹${amount} added to your RideNow Wallet`,
    });
  } catch (error) {
    next(error);
  }
};
