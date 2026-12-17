import Bus from '../models/Bus.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';

export const searchBuses = async (req, res, next) => {
  try {
    const { origin, destination, busType } = req.query;
    const filter = { isActive: true };

    if (origin) {
      filter['route.origin'] = { $regex: origin.trim(), $options: 'i' };
    }
    if (destination) {
      filter['route.destination'] = { $regex: destination.trim(), $options: 'i' };
    }
    if (busType && busType !== 'all') {
      filter.busType = busType;
    }

    const buses = await Bus.find(filter).sort({ pricePerSeat: 1 });
    res.json({ success: true, data: buses });
  } catch (error) {
    next(error);
  }
};

export const getBusById = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({ success: false, message: 'Bus not found' });
    }
    res.json({ success: true, data: bus });
  } catch (error) {
    next(error);
  }
};

export const getBookedSeats = async (req, res, next) => {
  try {
    const { id } = req.params;
    const journeyDate = req.query.date || new Date().toISOString().split('T')[0];

    const bookings = await Booking.find({
      bus: id,
      journeyDate,
      status: 'confirmed',
    });

    const bookedSeats = bookings.flatMap((b) =>
      b.seats.map((s) => s.seatNumber)
    );

    res.json({
      success: true,
      data: {
        busId: id,
        journeyDate,
        bookedSeats,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const bookBusSeats = async (req, res, next) => {
  try {
    const {
      busId,
      journeyDate,
      seats,
      boardingPoint,
      droppingPoint,
      paymentMethod = 'upi',
    } = req.body;

    if (!busId || !journeyDate || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Bus, journey date, and at least one seat are required',
      });
    }

    const bus = await Bus.findById(busId);
    if (!bus || !bus.isActive) {
      return res.status(404).json({ success: false, message: 'Bus not found or inactive' });
    }

    // Check seat availability for the chosen date
    const existingBookings = await Booking.find({
      bus: busId,
      journeyDate,
      status: 'confirmed',
    });

    const alreadyTaken = new Set(
      existingBookings.flatMap((b) => b.seats.map((s) => s.seatNumber))
    );

    const requestedNumbers = seats.map((s) => s.seatNumber);
    const conflict = requestedNumbers.find((num) => alreadyTaken.has(num));

    if (conflict) {
      return res.status(400).json({
        success: false,
        message: `Seat ${conflict} is already booked for ${journeyDate}. Please pick another seat.`,
      });
    }

    const totalAmount = bus.pricePerSeat * seats.length;

    if (paymentMethod === 'wallet') {
      const user = await User.findById(req.user._id);
      if (user.walletBalance < totalAmount) {
        return res.status(400).json({
          success: false,
          message: `Insufficient wallet balance (₹${user.walletBalance}). Ticket total is ₹${totalAmount}.`,
        });
      }
      user.walletBalance = Number((user.walletBalance - totalAmount).toFixed(2));
      await user.save();
    }

    const booking = await Booking.create({
      user: req.user._id,
      bus: bus._id,
      journeyDate,
      seats,
      boardingPoint: boardingPoint || bus.route.stops[0] || bus.route.origin,
      droppingPoint:
        droppingPoint ||
        bus.route.stops[bus.route.stops.length - 1] ||
        bus.route.destination,
      totalAmount,
      paymentMethod,
      paymentStatus: 'paid',
      status: 'confirmed',
    });

    await Payment.create({
      user: req.user._id,
      bookingType: 'bus',
      busBooking: booking._id,
      amount: totalAmount,
      method: paymentMethod,
      status: 'paid',
      description: `Bus Ticket ${bus.busNumber}: ${bus.route.origin} → ${bus.route.destination} (${requestedNumbers.join(', ')})`,
    });

    const populated = await Booking.findById(booking._id).populate('bus');

    if (req.io) {
      req.io.emit('bus:seat_updated', {
        busId: bus._id,
        journeyDate,
        bookedSeats: [...alreadyTaken, ...requestedNumbers],
      });
    }

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('bus')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: bookings });
  } catch (error) {
    next(error);
  }
};

export const cancelBusBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('bus');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (
      String(booking.user) !== String(req.user._id) &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled',
      });
    }

    booking.status = 'cancelled';
    booking.paymentStatus = 'refunded';
    await booking.save();

    // Refund to wallet on cancellation
    const user = await User.findById(booking.user);
    if (user) {
      user.walletBalance = Number((user.walletBalance + booking.totalAmount).toFixed(2));
      await user.save();
    }

    await Payment.findOneAndUpdate(
      { busBooking: booking._id },
      { status: 'refunded' }
    );

    res.json({
      success: true,
      data: booking,
      message: `Booking cancelled and ₹${booking.totalAmount} refunded to RideNow Wallet.`,
    });
  } catch (error) {
    next(error);
  }
};

export const createBus = async (req, res, next) => {
  try {
    const {
      operatorName,
      busNumber,
      busType,
      origin,
      destination,
      stops,
      departureTime,
      arrivalTime,
      duration,
      pricePerSeat,
      totalSeats = 32,
      amenities = ['AC', 'Wi-Fi', 'Live GPS'],
    } = req.body;

    if (!operatorName || !busNumber || !origin || !destination || !pricePerSeat) {
      return res.status(400).json({
        success: false,
        message: 'Operator, bus number, origin, destination, and price are required',
      });
    }

    const bus = await Bus.create({
      operatorName,
      busNumber,
      busType: busType || 'AC Seater',
      route: {
        origin,
        destination,
        stops: Array.isArray(stops)
          ? stops
          : typeof stops === 'string'
          ? stops.split(',').map((s) => s.trim()).filter(Boolean)
          : [origin, destination],
      },
      departureTime: departureTime || '08:00 AM',
      arrivalTime: arrivalTime || '12:00 PM',
      duration: duration || '4h 00m',
      pricePerSeat: Number(pricePerSeat),
      totalSeats: Number(totalSeats),
      amenities,
    });

    res.status(201).json({ success: true, data: bus });
  } catch (error) {
    next(error);
  }
};
