import crypto from 'crypto';
import Complaint from '../models/Complaint.js';
import { getDBStatus } from '../config/db.js';
import { memoryStore } from '../config/memoryStore.js';
import { buildCaseInsensitiveRegex, isValidObjectId } from '../utils/helpers.js';

const VALID_CATEGORIES = [
  'Roads & Transport',
  'Water Supply',
  'Electricity',
  'Sanitation & Waste',
  'Healthcare',
  'Public Safety',
];
const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const VALID_STATUSES = ['Pending', 'In Progress', 'Resolved'];

const getSlaTargetForPriority = (priority) => {
  if (priority === 'Critical') return 'Within 4 Hours';
  if (priority === 'High') return 'Within 12 Hours';
  return 'Within 24 Hours';
};

const formatTimeNow = () =>
  new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

const formatDateNow = () =>
  new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const buildStagesForStatus = (status, existingStages = []) => {
  const now = formatTimeNow();
  const loggedTime = existingStages[0]?.time || now;
  const reviewTime = existingStages[1]?.time && existingStages[1].time !== 'Pending' ? existingStages[1].time : now;
  const inspectTime = existingStages[2]?.time && existingStages[2].time !== 'Pending' ? existingStages[2].time : now;

  if (status === 'Resolved') {
    return [
      { label: 'Grievance Logged', time: loggedTime, completed: true, current: false },
      { label: 'Panchayat Review', time: reviewTime, completed: true, current: false },
      { label: 'Field Inspection', time: inspectTime, completed: true, current: false },
      { label: 'Resolution Completed', time: now, completed: true, current: false },
    ];
  }
  if (status === 'In Progress') {
    return [
      { label: 'Grievance Logged', time: loggedTime, completed: true, current: false },
      { label: 'Panchayat Review', time: reviewTime, completed: true, current: false },
      { label: 'Field Inspection', time: now, completed: false, current: true },
      { label: 'Resolution Completed', time: 'Pending', completed: false, current: false },
    ];
  }
  return [
    { label: 'Grievance Logged', time: loggedTime, completed: true, current: false },
    { label: 'Panchayat Review', time: 'Pending', completed: false, current: true },
    { label: 'Field Inspection', time: 'Pending', completed: false, current: false },
    { label: 'Resolution Completed', time: 'Pending', completed: false, current: false },
  ];
};

export const getComplaints = async (req, res) => {
  try {
    const { status, category, village } = req.query;

    if (getDBStatus()) {
      const query = {};
      if (status && status !== 'All') {
        query.status = buildCaseInsensitiveRegex(status, true);
      }
      if (category && category !== 'All') {
        query.category = buildCaseInsensitiveRegex(category, true);
      }
      if (village && village !== 'All') {
        query.village = buildCaseInsensitiveRegex(village);
      }
      const complaints = await Complaint.find(query).sort({ createdAt: -1 });
      return res.json({ success: true, count: complaints.length, complaints });
    }

    let result = [...memoryStore.complaints];
    if (status && status !== 'All') {
      result = result.filter((c) => c.status.toLowerCase() === status.toLowerCase());
    }
    if (category && category !== 'All') {
      result = result.filter((c) => c.category.toLowerCase() === category.toLowerCase());
    }
    if (village && village !== 'All') {
      result = result.filter((c) => c.village?.toLowerCase().includes(village.toLowerCase()));
    }

    return res.json({ success: true, count: result.length, complaints: result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createComplaint = async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      fullDescription,
      location,
      citizenName,
      citizenPhone,
      village,
      priority = 'Medium',
      affectedCount,
      gpsCoordinates,
      evidenceImage,
    } = req.body;

    if (!title || !String(title).trim() || !category || !description || !String(description).trim() || !location || !String(location).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, category, description, and location.',
      });
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}.`,
      });
    }

    const resolvedPriority = VALID_PRIORITIES.includes(priority) ? priority : 'Medium';
    const resolvedPhone = String(citizenPhone || req.user?.phone || '').trim();
    if (!resolvedPhone) {
      return res.status(400).json({
        success: false,
        message: 'A contact mobile number is required to register a grievance.',
      });
    }

    const year = new Date().getFullYear();
    const ticketId = `CMP-${year}-${crypto.randomInt(100, 999)}`;
    const officerName = 'Gram Panchayat Officer';
    const payload = {
      ticketId,
      title: String(title).trim(),
      category,
      description: String(description).trim(),
      fullDescription: String(fullDescription || description).trim(),
      location: String(location).trim(),
      village: String(village || req.user?.village || 'Rampur Panchayat').trim(),
      affectedCount: Number(affectedCount) > 0 ? Number(affectedCount) : 1,
      date: formatDateNow(),
      citizenName: String(citizenName || req.user?.name || 'Resident').trim(),
      citizenPhone: resolvedPhone,
      priority: resolvedPriority,
      status: 'Pending',
      assignedOfficer: officerName,
      officer: officerName,
      slaTarget: getSlaTargetForPriority(resolvedPriority),
      gpsCoordinates: gpsCoordinates ? String(gpsCoordinates).trim() : '',
      evidenceImage: evidenceImage ? String(evidenceImage).trim() : '',
      stages: buildStagesForStatus('Pending'),
    };

    if (getDBStatus()) {
      const complaint = await Complaint.create(payload);
      return res.status(201).json({ success: true, complaint });
    }

    const complaint = {
      id: `cmp-${Date.now()}`,
      ...payload,
      createdAt: new Date().toISOString(),
    };

    memoryStore.complaints.unshift(complaint);
    return res.status(201).json({ success: true, complaint });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateComplaintStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, assignedOfficer, voiceNoteText } = req.body;

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}.`,
      });
    }

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Complaint not found' });
      }
      const complaint = await Complaint.findById(id);
      if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

      if (status) {
        complaint.status = status;
        complaint.stages = buildStagesForStatus(status, complaint.stages);
      }
      if (assignedOfficer) {
        complaint.assignedOfficer = assignedOfficer;
        complaint.officer = assignedOfficer;
      }
      if (voiceNoteText !== undefined) {
        complaint.voiceNoteText = String(voiceNoteText).trim();
      }
      await complaint.save();
      return res.json({ success: true, complaint });
    }

    const complaint = memoryStore.complaints.find((c) => c.id === id || c.ticketId === id);
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

    if (status) {
      complaint.status = status;
      complaint.stages = buildStagesForStatus(status, complaint.stages);
    }
    if (assignedOfficer) {
      complaint.assignedOfficer = assignedOfficer;
      complaint.officer = assignedOfficer;
    }
    if (voiceNoteText !== undefined) {
      complaint.voiceNoteText = String(voiceNoteText).trim();
    }

    return res.json({ success: true, complaint });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
