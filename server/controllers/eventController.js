import CommunityEvent from '../models/CommunityEvent.js';
import { getDBStatus } from '../config/db.js';
import { memoryStore } from '../config/memoryStore.js';
import { buildCaseInsensitiveRegex, isValidObjectId } from '../utils/helpers.js';

export const getEvents = async (req, res) => {
  try {
    const { village } = req.query;

    if (getDBStatus()) {
      const query = {};
      if (village && village !== 'all' && village !== 'All') {
        query.village = buildCaseInsensitiveRegex(village);
      }
      const events = await CommunityEvent.find(query).sort({ createdAt: -1 });
      return res.json({ success: true, count: events.length, events });
    }

    let events = [...memoryStore.events];
    if (village && village !== 'all' && village !== 'All') {
      events = events.filter((e) => e.village?.toLowerCase().includes(village.toLowerCase()));
    }

    return res.json({ success: true, count: events.length, events });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createEvent = async (req, res) => {
  try {
    const { title, category, date, time, venue, village, organizer, description, entryFee } = req.body;
    if (!title || !category || !date || !time || !venue || !organizer) {
      return res.status(400).json({
        success: false,
        message: 'Title, category, date, time, venue, and organizer are required.',
      });
    }

    const numericFee = Number(entryFee) > 0 ? Number(entryFee) : 0;
    const payload = {
      title: String(title).trim(),
      category,
      date: String(date).trim(),
      time: String(time).trim(),
      venue: String(venue).trim(),
      village: String(village || req.user?.village || 'Rampur Panchayat').trim(),
      organizer: String(organizer).trim(),
      description: String(description || '').trim(),
      attendeesCount: 0,
      registeredUsers: [],
      attendees: [],
      isRegistrationOpen: true,
      createdBy: req.user?.name || 'Gram Panchayat',
      entryFee: numericFee,
      isFree: numericFee === 0,
    };

    if (getDBStatus()) {
      const event = await CommunityEvent.create(payload);
      return res.status(201).json({ success: true, event });
    }

    const event = { id: `evt-${Date.now()}`, ...payload };
    memoryStore.events.unshift(event);
    return res.status(201).json({ success: true, event });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const parseEventDateTime = (event) => {
  if (!event || !event.date) return null;
  try {
    const rawDateStr = String(event.date).trim();
    let parsed = new Date(rawDateStr);
    if (!isNaN(parsed.getTime())) {
      if (event.time) {
        const timeMatch = String(event.time).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (timeMatch) {
          let hours = parseInt(timeMatch[1], 10);
          const minutes = parseInt(timeMatch[2], 10);
          const meridiem = (timeMatch[3] || '').toUpperCase();
          if (meridiem === 'PM' && hours < 12) hours += 12;
          if (meridiem === 'AM' && hours === 12) hours = 0;
          parsed.setHours(hours, minutes, 0, 0);
        }
      }
      return parsed;
    }

    parsed = new Date(`${rawDateStr} 00:00:00`);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  } catch {
    // ignore parse errors
  }
  return null;
};

export const checkCanCancelRegistration = (event) => {
  const eventDateTime = parseEventDateTime(event);
  if (!eventDateTime) {
    // If date cannot be parsed, allow cancellation
    return { canCancel: true, hoursRemaining: null };
  }
  const now = new Date();
  const msRemaining = eventDateTime.getTime() - now.getTime();
  const hoursRemaining = msRemaining / (1000 * 60 * 60);

  if (hoursRemaining < 24) {
    return {
      canCancel: false,
      hoursRemaining: Math.max(0, Math.round(hoursRemaining * 10) / 10),
      message: `Cancellations are only permitted at least 24 hours prior to the camp start time. (Remaining: ${Math.max(0, Math.round(hoursRemaining * 10) / 10)}h)`,
    };
  }
  return { canCancel: true, hoursRemaining: Math.round(hoursRemaining * 10) / 10 };
};

export const registerEventAttendee = async (req, res) => {
  try {
    const { id } = req.params;
    const attendeeEmail = (req.user?.email || req.body?.email || '').trim().toLowerCase();
    const attendeeName = (req.body?.name || req.user?.name || 'Resident').trim();
    const attendeePhone = (req.body?.phone || req.user?.phone || '').trim();
    const attendeeRole = req.user?.role || req.body?.role || 'citizen';
    const attendeeVillage = req.user?.village || req.body?.village || '';
    const attendeeAge = (req.body?.age || '').toString().trim();
    const attendeeGender = (req.body?.gender || '').toString().trim();
    const attendeeBloodGroup = (req.body?.bloodGroup || '').toString().trim();
    const attendeeSpecialNeeds = (req.body?.specialNeeds || '').toString().trim();
    const attendeeNotes = (req.body?.notes || '').toString().trim();

    if (!attendeeEmail) {
      return res.status(400).json({
        success: false,
        message: 'A valid email or identifier is required to register.',
      });
    }

    const attendeeRecord = {
      name: attendeeName,
      email: attendeeEmail,
      phone: attendeePhone,
      role: attendeeRole,
      village: attendeeVillage,
      age: attendeeAge,
      gender: attendeeGender,
      bloodGroup: attendeeBloodGroup,
      specialNeeds: attendeeSpecialNeeds,
      notes: attendeeNotes,
      registeredAt: new Date(),
    };

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }
      const event = await CommunityEvent.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

      if (event.isRegistrationOpen === false) {
        return res.status(400).json({
          success: false,
          message: 'Registration for this camp is currently closed by the Panchayat.',
        });
      }

      if (event.registeredUsers.includes(attendeeEmail)) {
        return res.status(409).json({
          success: false,
          message: 'You are already registered for this camp.',
          event,
        });
      }

      event.registeredUsers.push(attendeeEmail);
      if (!event.attendees) event.attendees = [];
      event.attendees.push(attendeeRecord);
      event.attendeesCount = (event.attendeesCount || 0) + 1;
      await event.save();

      return res.json({
        success: true,
        event,
        attendeesCount: event.attendeesCount,
        message: 'Successfully registered for this camp!',
      });
    }

    const event = memoryStore.events.find((e) => e.id === id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    if (event.isRegistrationOpen === false) {
      return res.status(400).json({
        success: false,
        message: 'Registration for this camp is currently closed by the Panchayat.',
      });
    }

    if (!Array.isArray(event.registeredUsers)) event.registeredUsers = [];
    if (!Array.isArray(event.attendees)) event.attendees = [];

    if (event.registeredUsers.includes(attendeeEmail)) {
      return res.status(409).json({
        success: false,
        message: 'You are already registered for this camp.',
        event,
      });
    }

    event.registeredUsers.push(attendeeEmail);
    event.attendees.push(attendeeRecord);
    event.attendeesCount = (event.attendeesCount || 0) + 1;

    return res.json({
      success: true,
      event,
      attendeesCount: event.attendeesCount,
      message: 'Successfully registered for this camp!',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleEventRegistration = async (req, res) => {
  try {
    const { id } = req.params;

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }
      const event = await CommunityEvent.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

      event.isRegistrationOpen = event.isRegistrationOpen === false;
      await event.save();

      return res.json({
        success: true,
        message: `Camp registration is now ${event.isRegistrationOpen ? 'OPEN' : 'CLOSED'}.`,
        event,
      });
    }

    const event = memoryStore.events.find((e) => e.id === id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    event.isRegistrationOpen = event.isRegistrationOpen === false;

    return res.json({
      success: true,
      message: `Camp registration is now ${event.isRegistrationOpen ? 'OPEN' : 'CLOSED'}.`,
      event,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getEventAttendees = async (req, res) => {
  try {
    const { id } = req.params;

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }
      const event = await CommunityEvent.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

      return res.json({
        success: true,
        eventTitle: event.title,
        attendees: event.attendees || [],
        count: event.attendees?.length || event.attendeesCount || 0,
      });
    }

    const event = memoryStore.events.find((e) => e.id === id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    return res.json({
      success: true,
      eventTitle: event.title,
      attendees: event.attendees || [],
      count: event.attendees?.length || event.attendeesCount || 0,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const unregisterEventAttendee = async (req, res) => {
  try {
    const { id } = req.params;
    const attendeeEmail = (req.user?.email || req.body?.email || '').trim().toLowerCase();

    if (!attendeeEmail) {
      return res.status(400).json({ success: false, message: 'Attendee email is required to cancel registration' });
    }

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }
      const event = await CommunityEvent.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

      const wasRegistered = (event.registeredUsers || []).includes(attendeeEmail);
      if (!wasRegistered) {
        return res.status(400).json({
          success: false,
          message: 'You are not currently registered for this camp.',
        });
      }

      // Check 24hr cancellation policy for regular users (admins can cancel anytime)
      if (req.user?.role !== 'admin') {
        const cancelCheck = checkCanCancelRegistration(event);
        if (!cancelCheck.canCancel) {
          return res.status(400).json({
            success: false,
            message: cancelCheck.message || 'Cannot cancel registration less than 24 hours prior to the camp.',
          });
        }
      }

      event.registeredUsers = (event.registeredUsers || []).filter((e) => e.toLowerCase() !== attendeeEmail);
      event.attendees = (event.attendees || []).filter(
        (a) => (typeof a === 'string' ? a.toLowerCase() : (a.email || '').toLowerCase()) !== attendeeEmail
      );
      event.attendeesCount = Math.max(0, (event.attendeesCount || 1) - 1);
      await event.save();

      return res.json({
        success: true,
        message: 'Camp registration cancelled successfully.',
        event,
        attendeesCount: event.attendeesCount,
      });
    }

    const event = memoryStore.events.find((e) => e.id === id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    if (!Array.isArray(event.registeredUsers)) event.registeredUsers = [];
    if (!Array.isArray(event.attendees)) event.attendees = [];

    const wasRegistered = event.registeredUsers.includes(attendeeEmail);
    if (!wasRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are not currently registered for this camp.',
      });
    }

    // Check 24hr cancellation policy for regular users
    if (req.user?.role !== 'admin') {
      const cancelCheck = checkCanCancelRegistration(event);
      if (!cancelCheck.canCancel) {
        return res.status(400).json({
          success: false,
          message: cancelCheck.message || 'Cannot cancel registration less than 24 hours prior to the camp.',
        });
      }
    }

    event.registeredUsers = event.registeredUsers.filter((e) => e.toLowerCase() !== attendeeEmail);
    event.attendees = event.attendees.filter(
      (a) => (typeof a === 'string' ? a.toLowerCase() : (a.email || '').toLowerCase()) !== attendeeEmail
    );
    event.attendeesCount = Math.max(0, (event.attendeesCount || 1) - 1);

    return res.json({
      success: true,
      message: 'Camp registration cancelled successfully.',
      event,
      attendeesCount: event.attendeesCount,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
