import mongoose from 'mongoose';

const RideSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    vehicleCategory: {
      type: String,
      enum: ['bike', 'auto', 'mini', 'sedan', 'suv'],
      default: 'mini',
    },
    pickup: {
      address: { type: String, required: true, trim: true },
      lat: { type: Number, default: 12.9716 },
      lng: { type: Number, default: 77.5946 },
    },
    dropoff: {
      address: { type: String, required: true, trim: true },
      lat: { type: Number, default: 12.9352 },
      lng: { type: Number, default: 77.6245 },
    },
    distanceKm: {
      type: Number,
      required: true,
      min: 0.5,
    },
    durationMin: {
      type: Number,
      required: true,
      min: 2,
    },
    fare: {
      type: Number,
      required: true,
      min: 0,
    },
    surgeMultiplier: {
      type: Number,
      default: 1.0,
    },
    status: {
      type: String,
      enum: [
        'requested',
        'accepted',
        'arriving',
        'in_progress',
        'completed',
        'cancelled',
      ],
      default: 'requested',
    },
    otp: {
      type: String,
      default: () => String(Math.floor(1000 + Math.random() * 9000)),
    },
    otpExpiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 1000),
    },
    paymentMethod: {
      type: String,
      enum: ['wallet', 'upi', 'card', 'cash'],
      default: 'wallet',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded'],
      default: 'pending',
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    feedback: {
      type: String,
      trim: true,
    },
    cancelledBy: {
      type: String,
      enum: ['customer', 'driver', 'admin', null],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Ride', RideSchema);
