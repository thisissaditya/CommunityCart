import mongoose from 'mongoose';

const emergencyAlertSchema = new mongoose.Schema(
  {
    alertId: {
      type: String,
      required: true,
      unique: true,
    },
    citizenName: {
      type: String,
      default: 'Resident',
    },
    phone: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      default: 'Unspecified location',
    },
    serviceType: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Dispatched', 'Acknowledged', 'Resolved'],
      default: 'Dispatched',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.EmergencyAlert || mongoose.model('EmergencyAlert', emergencyAlertSchema);
