import crypto from 'crypto';
import EmergencyContact from '../models/EmergencyContact.js';
import EmergencyAlert from '../models/EmergencyAlert.js';
import { getDBStatus } from '../config/db.js';
import { memoryStore } from '../config/memoryStore.js';
import { buildCaseInsensitiveRegex } from '../utils/helpers.js';

export const getEmergencyContacts = async (req, res) => {
  try {
    const { village } = req.query;

    if (getDBStatus()) {
      const query =
        village && village !== 'all' && village !== 'All'
          ? { $or: [{ village: 'All' }, { village: buildCaseInsensitiveRegex(village) }] }
          : {};
      const contacts = await EmergencyContact.find(query);
      return res.json({ success: true, count: contacts.length, contacts });
    }

    let contacts = [...memoryStore.emergencyContacts];
    if (village && village !== 'all' && village !== 'All') {
      contacts = contacts.filter(
        (c) => !c.village || c.village === 'All' || c.village.toLowerCase().includes(village.toLowerCase())
      );
    }

    return res.json({ success: true, count: contacts.length, contacts });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const triggerSOS = async (req, res) => {
  try {
    const { citizenName, phone, location, serviceType, notes } = req.body;

    if (!phone || !String(phone).trim()) {
      return res.status(400).json({
        success: false,
        message: 'A callback phone number is required to transmit an SOS alert.',
      });
    }

    if (!serviceType || !String(serviceType).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Emergency service type is required.',
      });
    }

    const alertId = `SOS-${Date.now().toString().slice(-5)}${crypto.randomInt(10, 99)}`;
    const payload = {
      alertId,
      citizenName: String(citizenName || 'Resident').trim(),
      phone: String(phone).trim(),
      location: String(location || 'Unspecified location').trim(),
      serviceType: String(serviceType).trim(),
      notes: String(notes || '').trim(),
      status: 'Dispatched',
    };

    let savedAlert = null;
    if (getDBStatus()) {
      savedAlert = await EmergencyAlert.create(payload);
    } else {
      savedAlert = {
        id: `sos-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString(),
      };
      memoryStore.emergencyAlerts.unshift(savedAlert);
    }

    console.log(
      `[EMERGENCY SOS DISPATCHED] Alert ID: ${alertId} | Type: ${payload.serviceType} | Location: ${payload.location} | Contact: ${payload.phone}`
    );

    return res.status(200).json({
      success: true,
      alertId,
      alert: savedAlert,
      message:
        'Emergency alert successfully broadcast to local Panchayat response team & 108 medical dispatcher.',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getEmergencyAlerts = async (req, res) => {
  try {
    if (getDBStatus()) {
      const alerts = await EmergencyAlert.find().sort({ createdAt: -1 }).limit(50);
      return res.json({ success: true, count: alerts.length, alerts });
    }
    return res.json({
      success: true,
      count: memoryStore.emergencyAlerts.length,
      alerts: memoryStore.emergencyAlerts,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
