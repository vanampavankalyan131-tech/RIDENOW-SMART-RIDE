import mongoose from 'mongoose';

const SeatPassengerSchema = new mongoose.Schema(
  {
    seatNumber: { type: String, required: true },
    passengerName: { type: String, required: true, trim: true },
    passengerAge: { type: Number, default: 28 },
    passengerGender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Other' },
  },
  { _id: false }
);

const BookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: true,
    },
    journeyDate: {
      type: String,
      required: true, // YYYY-MM-DD
    },
    seats: {
      type: [SeatPassengerSchema],
      validate: [(arr) => arr.length > 0, 'At least one seat must be selected'],
    },
    boardingPoint: {
      type: String,
      required: true,
    },
    droppingPoint: {
      type: String,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    bookingCode: {
      type: String,
      unique: true,
      default: () => `RNB-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'completed'],
      default: 'confirmed',
    },
    paymentMethod: {
      type: String,
      enum: ['wallet', 'upi', 'card'],
      default: 'upi',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded'],
      default: 'paid',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Booking', BookingSchema);
