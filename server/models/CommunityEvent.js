import mongoose from 'mongoose';

const attendeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, default: '' },
    role: { type: String, default: 'citizen' },
    village: { type: String, default: '' },
    age: { type: String, default: '' },
    gender: { type: String, default: '' },
    bloodGroup: { type: String, default: '' },
    specialNeeds: { type: String, default: '' },
    notes: { type: String, default: '' },
    registeredAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const communityEventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['Health Camp', 'Blood Donation', 'Farmer Workshop', 'Panchayat Meet', 'Cultural/Festive'],
      required: true,
    },
    date: {
      type: String,
      required: true,
    },
    time: {
      type: String,
      required: true,
    },
    venue: {
      type: String,
      required: true,
    },
    village: {
      type: String,
      default: 'Rampur Panchayat',
    },
    organizer: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    attendeesCount: {
      type: Number,
      default: 0,
    },
    registeredUsers: {
      type: [String],
      default: [],
    },
    attendees: {
      type: [attendeeSchema],
      default: [],
    },
    isRegistrationOpen: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: String,
      default: 'Gram Panchayat',
    },
    entryFee: {
      type: Number,
      default: 0,
    },
    isFree: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.CommunityEvent || mongoose.model('CommunityEvent', communityEventSchema);
