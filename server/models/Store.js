import mongoose from 'mongoose';

const storeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['food', 'grocery', 'pharmacy', 'services'],
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    ownerName: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      default: '',
    },
    village: {
      type: String,
      required: true,
      default: 'Rampur Panchayat',
    },
    address: {
      type: String,
      default: 'Village Main Market',
    },
    rating: {
      type: Number,
      default: 4.5,
    },
    deliveryTime: {
      type: String,
      default: '20-30 mins',
    },
    deliveryFee: {
      type: Number,
      default: 0,
    },
    minOrder: {
      type: Number,
      default: 50,
    },
    openHours: {
      type: String,
      default: '07:00 AM - 09:30 PM',
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    image: {
      type: String,
      default: '',
    },
    featuredBadge: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Store || mongoose.model('Store', storeSchema);
