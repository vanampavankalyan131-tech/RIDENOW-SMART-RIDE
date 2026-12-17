import mongoose from 'mongoose';

const BusSchema = new mongoose.Schema(
  {
    operatorName: {
      type: String,
      required: true,
      trim: true,
    },
    busNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    busType: {
      type: String,
      enum: ['AC Sleeper', 'AC Seater', 'Volvo Multi-Axle', 'Electric Express'],
      default: 'AC Seater',
    },
    route: {
      origin: { type: String, required: true, trim: true },
      destination: { type: String, required: true, trim: true },
      stops: [{ type: String, trim: true }],
    },
    departureTime: {
      type: String,
      required: true,
    },
    arrivalTime: {
      type: String,
      required: true,
    },
    duration: {
      type: String,
      required: true,
    },
    pricePerSeat: {
      type: Number,
      required: true,
      min: 50,
    },
    totalSeats: {
      type: Number,
      default: 32,
      min: 16,
      max: 50,
    },
    amenities: [{ type: String }],
    rating: {
      type: Number,
      default: 4.6,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Bus', BusSchema);
