import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide full name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email or phone identifier'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false,
    },
    role: {
      type: String,
      enum: ['citizen', 'vendor', 'admin'],
      default: 'citizen',
    },
    approvalStatus: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'approved',
    },
    isSarpanch: {
      type: Boolean,
      default: false,
    },
    approvedBy: {
      type: String,
      default: null,
    },
    village: {
      type: String,
      default: 'Rampur Panchayat',
      trim: true,
    },
    storeName: {
      type: String,
      default: null,
      trim: true,
    },
    storeCategory: {
      type: String,
      enum: ['food', 'restaurant', 'grocery', 'pharmacy', 'agro', 'services', null],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ phone: 1 });

export default mongoose.models.User || mongoose.model('User', userSchema);
