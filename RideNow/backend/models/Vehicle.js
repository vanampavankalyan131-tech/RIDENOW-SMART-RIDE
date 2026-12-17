import mongoose from 'mongoose';

const VehicleSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
    },
    category: {
      type: String,
      enum: ['bike', 'auto', 'mini', 'sedan', 'suv'],
      required: true,
      default: 'mini',
    },
    make: {
      type: String,
      required: true,
      trim: true,
    },
    model: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: Number,
      default: 2024,
    },
    color: {
      type: String,
      default: 'Midnight Silver',
    },
    plateNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    capacity: {
      type: Number,
      default: 4,
      min: 1,
      max: 7,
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

export default mongoose.model('Vehicle', VehicleSchema);
