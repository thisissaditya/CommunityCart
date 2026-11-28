import mongoose from 'mongoose';

const stageSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    time: { type: String, default: 'Pending' },
    completed: { type: Boolean, default: false },
    current: { type: Boolean, default: false },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['Roads & Transport', 'Water Supply', 'Electricity', 'Sanitation & Waste', 'Healthcare', 'Public Safety'],
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    fullDescription: {
      type: String,
      default: '',
    },
    location: {
      type: String,
      required: true,
    },
    village: {
      type: String,
      default: 'Rampur Panchayat',
    },
    affectedCount: {
      type: Number,
      default: 1,
    },
    date: {
      type: String,
      default: '',
    },
    citizenName: {
      type: String,
      required: true,
    },
    citizenPhone: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Resolved'],
      default: 'Pending',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    assignedOfficer: {
      type: String,
      default: 'Panchayat Seva Officer',
    },
    officer: {
      type: String,
      default: 'Panchayat Seva Officer',
    },
    officerPhone: {
      type: String,
      default: '',
    },
    gpsCoordinates: {
      type: String,
      default: '',
    },
    evidenceImage: {
      type: String,
      default: '',
    },
    voiceNoteText: {
      type: String,
      default: '',
    },
    voiceNoteUrl: {
      type: String,
      default: '',
    },
    slaTarget: {
      type: String,
      default: 'Within 24 Hours',
    },
    stages: {
      type: [stageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema);
