import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  fetchEvents,
  createEventApi,
  registerForEventApi,
  unregisterForEventApi,
  toggleEventRegistrationApi,
  fetchEventAttendeesApi,
} from '../../services/api';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Heart,
  Award,
  ChevronDown,
  AlertCircle,
  RefreshCw,
  PlusCircle,
  X,
  Lock,
  Unlock,
  ShieldCheck,
  CheckCircle2,
  Banknote,
  ClipboardList,
  AlertTriangle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CATEGORIES = [
  'Health Camp',
  'Blood Donation',
  'Farmer Workshop',
  'Panchayat Meet',
  'Cultural/Festive',
];

// Helper to determine if cancellation is within 24 hours of event start
const getCancellationEligibility = (event) => {
  if (!event || !event.date) return { canCancel: true, hoursRemaining: null };
  try {
    const rawDateStr = String(event.date).trim();
    let parsed = new Date(rawDateStr);
    if (isNaN(parsed.getTime())) {
      parsed = new Date(`${rawDateStr} 00:00:00`);
    }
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
      const now = new Date();
      const msRemaining = parsed.getTime() - now.getTime();
      const hoursRemaining = msRemaining / (1000 * 60 * 60);

      if (hoursRemaining < 24) {
        return {
          canCancel: false,
          hoursRemaining: Math.max(0, Math.round(hoursRemaining * 10) / 10),
          reason: `Cancellation closed: less than 24h remaining (${Math.max(0, Math.round(hoursRemaining * 10) / 10)}h left).`,
        };
      }
      return {
        canCancel: true,
        hoursRemaining: Math.round(hoursRemaining * 10) / 10,
      };
    }
  } catch {
    // fallback
  }
  return { canCancel: true, hoursRemaining: null };
};

export const EventsSection = () => {
  const { currentUser, selectedVillage, setIsAuthModalOpen, showToast } = useApp();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [registeredIds, setRegisteredIds] = useState([]);
  const [submittingId, setSubmittingId] = useState(null);
  const [expandedIds, setExpandedIds] = useState({});

  // Registration Modal State (For filling camp registration form)
  const [registeringEvent, setRegisteringEvent] = useState(null);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regVillage, setRegVillage] = useState('');
  const [regAge, setRegAge] = useState('');
  const [regGender, setRegGender] = useState('Male');
  const [regBloodGroup, setRegBloodGroup] = useState('');
  const [regNotes, setRegNotes] = useState('');
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  // Panchayat Admin Controls
  const isPanchayatAdmin = currentUser?.role === 'admin';
  const [showAddModal, setShowAddModal] = useState(false);
  const [attendeeModalEvent, setAttendeeModalEvent] = useState(null);
  const [attendeesList, setAttendeesList] = useState([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  // New Camp Form State
  const [campTitle, setCampTitle] = useState('');
  const [campCategory, setCampCategory] = useState('Health Camp');
  const [campDate, setCampDate] = useState('');
  const [campTime, setCampTime] = useState('');
  const [campVenue, setCampVenue] = useState('');
  const [campVillage, setCampVillage] = useState('');
  const [campOrganizer, setCampOrganizer] = useState('');
  const [campDescription, setCampDescription] = useState('');
  const [campEntryFee, setCampEntryFee] = useState('0');
  const [isSubmittingCamp, setIsSubmittingCamp] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setCampVillage(selectedVillage || currentUser.village || 'Rampur Panchayat');
      setCampOrganizer(currentUser.name ? `${currentUser.name} (Panchayat)` : 'Gram Panchayat');
    }
  }, [currentUser, selectedVillage]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const res = await fetchEvents(selectedVillage);
    setLoading(false);

    if (res.success) {
      setEvents(res.events);
    } else {
      setEvents([]);
      setErrorMsg(res.message || 'Unable to load community events.');
    }
  }, [selectedVillage]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenRegisterModal = (event) => {
    if (!currentUser) {
      showToast('Please sign in to register for this camp.', 'info');
      setIsAuthModalOpen(true);
      return;
    }

    if (event.isRegistrationOpen === false) {
      showToast('Registration for this camp is currently closed.', 'error');
      return;
    }

    setRegisteringEvent(event);
    setRegName(currentUser.name || '');
    setRegEmail(currentUser.email || '');
    setRegPhone(currentUser.phone || '');
    setRegVillage(currentUser.village || selectedVillage || '');
    setRegAge('');
    setRegGender('Male');
    setRegBloodGroup('');
    setRegNotes('');
  };

  const handleSubmitRegistration = async (e) => {
    e.preventDefault();
    if (!registeringEvent) return;

    if (!regName.trim() || !regEmail.trim()) {
      showToast('Name and email are required to register.', 'error');
      return;
    }

    setIsSubmittingReg(true);
    const res = await registerForEventApi(registeringEvent.id, {
      name: regName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim(),
      role: currentUser?.role || 'citizen',
      village: regVillage.trim(),
      age: regAge.trim(),
      gender: regGender,
      bloodGroup: regBloodGroup.trim(),
      notes: regNotes.trim(),
    });
    setIsSubmittingReg(false);

    if (res.success) {
      setRegisteredIds((prev) => [...prev, registeringEvent.id]);
      setEvents((prev) =>
        prev.map((e) =>
          e.id === registeringEvent.id
            ? res.event || {
                ...e,
                attendeesCount: (e.attendeesCount || 0) + 1,
                registeredUsers: [...(e.registeredUsers || []), regEmail.trim().toLowerCase()],
              }
            : e
        )
      );
      showToast(
        registeringEvent.entryFee > 0
          ? `Registered for ${registeringEvent.title}! Entry fee of ₹${registeringEvent.entryFee} is payable at venue (Cash/UPI).`
          : `Successfully registered for ${registeringEvent.title}!`
      );
      setRegisteringEvent(null);
    } else {
      showToast(res.message || 'Registration failed. Please try again.', 'error');
    }
  };

  const handleCancelRegistration = async (event) => {
    if (submittingId === event.id) return;

    if (!currentUser) {
      showToast('Please sign in to manage your registration.', 'info');
      setIsAuthModalOpen(true);
      return;
    }

    // Check client-side 24h eligibility
    if (currentUser?.role !== 'admin') {
      const eligibility = getCancellationEligibility(event);
      if (!eligibility.canCancel) {
        showToast(eligibility.reason || 'Cancellations must be done at least 24 hours prior to the camp.', 'error');
        return;
      }
    }

    const confirmCancel = window.confirm(
      `Are you sure you want to cancel your registration for "${event.title}"?`
    );
    if (!confirmCancel) return;

    setSubmittingId(event.id);
    const res = await unregisterForEventApi(event.id, currentUser.email);
    setSubmittingId(null);

    if (res.success) {
      setRegisteredIds((prev) => prev.filter((id) => id !== event.id));
      setEvents((prev) =>
        prev.map((e) =>
          e.id === event.id
            ? res.event || {
                ...e,
                attendeesCount: Math.max(0, (e.attendeesCount || 1) - 1),
                registeredUsers: (e.registeredUsers || []).filter(
                  (em) => em.toLowerCase() !== currentUser.email.toLowerCase()
                ),
              }
            : e
        )
      );
      showToast(`Registration for "${event.title}" has been cancelled.`, 'info');
    } else {
      showToast(res.message || 'Failed to cancel registration.', 'error');
    }
  };

  const handleToggleRegistration = async (eventId) => {
    setTogglingId(eventId);
    const res = await toggleEventRegistrationApi(eventId);
    setTogglingId(null);

    if (res.success && res.event) {
      setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
      showToast(res.message || 'Camp registration status updated.');
    } else {
      showToast(res.message || 'Failed to update registration status.', 'error');
    }
  };

  const handleOpenAttendees = async (event) => {
    setAttendeeModalEvent(event);
    setLoadingAttendees(true);
    const res = await fetchEventAttendeesApi(event.id);
    setLoadingAttendees(false);

    if (res.success) {
      setAttendeesList(res.attendees || []);
    } else {
      setAttendeesList([]);
      showToast(res.message || 'Failed to load attendee list.', 'error');
    }
  };

  const handleCreateCamp = async (e) => {
    e.preventDefault();
    if (!campTitle.trim() || !campDate.trim() || !campTime.trim() || !campVenue.trim()) {
      showToast('Please fill all required camp details.', 'error');
      return;
    }

    setIsSubmittingCamp(true);
    const payload = {
      title: campTitle.trim(),
      category: campCategory,
      date: campDate.trim(),
      time: campTime.trim(),
      venue: campVenue.trim(),
      village: campVillage.trim() || selectedVillage || 'Rampur Panchayat',
      organizer: campOrganizer.trim() || 'Gram Panchayat',
      description: campDescription.trim(),
      entryFee: Number(campEntryFee) || 0,
    };

    const res = await createEventApi(payload);
    setIsSubmittingCamp(false);

    if (res.success) {
      showToast(`Camp "${payload.title}" created successfully!`);
      setShowAddModal(false);
      setCampTitle('');
      setCampDate('');
      setCampTime('');
      setCampVenue('');
      setCampDescription('');
      setCampEntryFee('0');
      loadEvents();
    } else {
      showToast(res.message || 'Failed to create camp.', 'error');
    }
  };

  return (
    <div className="my-8">
      {/* Banner */}
      <div className="bg-gradient-to-br from-emerald-900 to-emerald-700 rounded-3xl p-6 sm:p-10 text-white mb-8 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-white/20 text-emerald-100 px-3 py-1 rounded-full text-xs font-bold mb-3">
              <Heart size={14} />
              <span>Community Wellness &amp; Welfare Camps</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
              Health Camps &amp; Outreach Drives
            </h2>
            <p className="text-emerald-100 text-sm max-w-2xl leading-relaxed">
              Medical screening camps, blood donation drives, and agricultural workshops organized by
              the Gram Panchayat{selectedVillage ? ` in ${selectedVillage}` : ''}.
            </p>
          </div>

          {isPanchayatAdmin && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="btn-primary bg-white text-emerald-900 hover:bg-emerald-50 px-5 py-3 rounded-xl font-bold flex items-center gap-2 self-start md:self-center shadow-lg transition-transform hover:scale-105"
            >
              <PlusCircle size={18} className="text-emerald-700" />
              <span>Set Up New Camp</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={loadEvents} className="btn-secondary text-xs py-1.5 px-3">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-400 text-sm">
          <RefreshCw size={26} className="animate-spin mx-auto mb-2" />
          Loading upcoming camps &amp; outreach events...
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
          <Calendar size={42} className="text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-800 mb-1">No upcoming camps scheduled</h3>
          <p className="text-sm text-slate-500 mb-4">
            {isPanchayatAdmin
              ? 'Click "Set Up New Camp" above to schedule a health camp or blood donation drive.'
              : 'Check back soon for new community wellness drives.'}
          </p>
          {isPanchayatAdmin && (
            <button
              type="button"
              className="btn-primary mx-auto"
              onClick={() => setShowAddModal(true)}
            >
              <PlusCircle size={16} />
              <span>Schedule First Camp</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((evt) => {
            const isReg =
              registeredIds.includes(evt.id) ||
              (currentUser?.email &&
                Array.isArray(evt.registeredUsers) &&
                evt.registeredUsers.includes(currentUser.email.toLowerCase()));
            const isExpanded = Boolean(expandedIds[evt.id]);
            const isClosed = evt.isRegistrationOpen === false;

            return (
              <motion.div
                key={evt.id}
                layout
                whileHover={{ y: -2 }}
                transition={{ duration: 0.2 }}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col gap-3.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="bg-emerald-50 text-emerald-700 text-xs font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-100">
                    {evt.category || 'Health Camp'}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isClosed ? (
                      <span className="bg-red-50 text-red-700 text-[11px] font-extrabold px-2 py-0.5 rounded-full border border-red-200">
                        Registration Closed
                      </span>
                    ) : (
                      <span className="bg-emerald-50 text-emerald-700 text-[11px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-200">
                        Registration Open
                      </span>
                    )}
                    {evt.entryFee && Number(evt.entryFee) > 0 ? (
                      <span className="bg-amber-50 text-amber-800 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1" title="Payable at event venue via Cash or UPI">
                        <Banknote size={12} className="text-amber-600" />
                        ₹{evt.entryFee} • Pay on Site
                      </span>
                    ) : (
                      <span className="bg-primary-50 text-primary-700 text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                        FREE ENTRY
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="text-lg font-extrabold text-slate-900 leading-snug">{evt.title}</h3>

                <div className="bg-slate-50 p-3.5 rounded-xl text-xs text-slate-700 flex flex-col gap-2">
                  {evt.date && (
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-primary flex-shrink-0" />
                      <span>
                        <strong>Date:</strong> {evt.date}
                      </span>
                    </div>
                  )}
                  {evt.time && (
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-primary flex-shrink-0" />
                      <span>
                        <strong>Time:</strong> {evt.time}
                      </span>
                    </div>
                  )}
                  {evt.venue && (
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-primary flex-shrink-0" />
                      <span className="truncate">
                        <strong>Venue:</strong> {evt.venue}
                      </span>
                    </div>
                  )}
                </div>

                {/* More Info Accordion */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleExpand(evt.id)}
                    aria-expanded={isExpanded}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-primary transition-colors"
                  >
                    <span>{isExpanded ? 'Hide camp details' : 'More info'}</span>
                    <motion.span
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="inline-flex"
                    >
                      <ChevronDown size={14} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-2">
                          {evt.description && <p className="leading-relaxed">{evt.description}</p>}
                          {evt.organizer && (
                            <div className="flex items-center gap-1.5 text-slate-700 pt-1 border-t border-slate-200/70">
                              <Award size={13} className="text-emerald-600 flex-shrink-0" />
                              <span>
                                <strong>Organizer:</strong> {evt.organizer}
                              </span>
                            </div>
                          )}
                          {evt.village && (
                            <div className="text-slate-500">
                              <strong>Village / Ward:</strong> {evt.village}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Panchayat Admin Controls Bar */}
                {isPanchayatAdmin && (
                  <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/60 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                      <span className="flex items-center gap-1">
                        <ShieldCheck size={14} className="text-amber-700" />
                        Panchayat Admin Controls
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleOpenAttendees(evt)}
                        className="btn-secondary text-[11px] py-1 px-2.5 bg-white border-amber-300 hover:bg-amber-100/60 text-amber-950 font-bold"
                      >
                        View Registrations ({evt.attendeesCount || 0})
                      </button>

                      <button
                        type="button"
                        disabled={togglingId === evt.id}
                        onClick={() => handleToggleRegistration(evt.id)}
                        className={`text-[11px] py-1 px-2.5 rounded-lg font-bold border transition-colors flex items-center gap-1 ${
                          isClosed
                            ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                            : 'bg-red-600 text-white border-red-700 hover:bg-red-700'
                        }`}
                      >
                        {isClosed ? (
                          <>
                            <Unlock size={11} /> Re-open Registration
                          </>
                        ) : (
                          <>
                            <Lock size={11} /> Close Registration
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Citizen / Vendor Register Footer */}
                <div className="flex items-center justify-between border-t border-dashed border-slate-200 pt-3.5 mt-auto flex-wrap gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Users size={15} />
                    <span>
                      <strong>{evt.attendeesCount ?? 0}</strong> registered
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isReg ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                          <CheckCircle2 size={13} /> Registered
                        </span>
                        {(() => {
                          const eligibility = getCancellationEligibility(evt);
                          return (
                            <button
                              type="button"
                              onClick={() => handleCancelRegistration(evt)}
                              disabled={submittingId === evt.id || (!isPanchayatAdmin && !eligibility.canCancel)}
                              title={
                                !isPanchayatAdmin && !eligibility.canCancel
                                  ? eligibility.reason
                                  : 'Cancel your camp registration'
                              }
                              className={`text-xs px-2.5 py-1 rounded-lg font-bold border transition-colors ${
                                !isPanchayatAdmin && !eligibility.canCancel
                                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                  : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                              }`}
                            >
                              {submittingId === evt.id ? 'Cancelling...' : 'Cancel Reg.'}
                            </button>
                          );
                        })()}
                      </>
                    ) : isClosed ? (
                      <span className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                        Registration Closed
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
                        onClick={() => handleOpenRegisterModal(evt)}
                        disabled={submittingId === evt.id}
                      >
                        {submittingId === evt.id
                          ? 'Processing...'
                          : evt.entryFee > 0
                          ? `Register (Pay ₹${evt.entryFee} on Site)`
                          : 'Register Free'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* MODAL: Set Up New Camp (Panchayat Only) */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              className="modal-card max-w-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Heart size={20} className="text-emerald-600" />
                  <h3 className="text-xl font-bold">Set Up Health Camp / Outreach Drive</h3>
                </div>
                <button
                  type="button"
                  className="modal-close-btn static"
                  aria-label="Close modal"
                  onClick={() => setShowAddModal(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-xs text-slate-500 mb-5">
                Official Panchayat feature to publish medical camps, blood donation drives, or farmer
                training sessions.
              </p>

              <form onSubmit={handleCreateCamp} className="flex flex-col gap-3.5 text-sm">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Camp / Drive Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Free Blood Sugar &amp; Blood Donation Drive"
                    value={campTitle}
                    onChange={(e) => setCampTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={campCategory}
                      onChange={(e) => setCampCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Village / Area
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Rampur Panchayat"
                      value={campVillage}
                      onChange={(e) => setCampVillage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Date *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Oct 15, 2026"
                      value={campDate}
                      onChange={(e) => setCampDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Timing *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 09:00 AM - 02:00 PM"
                      value={campTime}
                      onChange={(e) => setCampTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Venue / Location *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Panchayat Bhavan Hall, Main Chowk"
                    value={campVenue}
                    onChange={(e) => setCampVenue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Organizer *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Red Cross &amp; Gram Panchayat"
                      value={campOrganizer}
                      onChange={(e) => setCampOrganizer(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Entry Fee (₹, 0 = Free) — Attendees pay on site
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={campEntryFee}
                      onChange={(e) => setCampEntryFee(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Description &amp; Instructions
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Mention who can attend, what documents are required (Aadhaar, blood group cards), and doctor specialties..."
                    value={campDescription}
                    onChange={(e) => setCampDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 mt-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setShowAddModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingCamp}
                    className="btn-primary bg-emerald-700 hover:bg-emerald-800"
                  >
                    {isSubmittingCamp ? 'Publishing...' : 'Publish Camp'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: View Attendees (Panchayat Only) */}
      <AnimatePresence>
        {attendeeModalEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setAttendeeModalEvent(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              className="modal-card max-w-xl max-h-[85vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-1 pb-3 border-b border-slate-100 flex-shrink-0">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Camp Registered Attendees</h3>
                  <p className="text-xs text-slate-500 truncate max-w-md">
                    {attendeeModalEvent.title}
                  </p>
                </div>
                <button
                  type="button"
                  className="modal-close-btn static"
                  onClick={() => setAttendeeModalEvent(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 my-3 pr-1">
                {loadingAttendees ? (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2" />
                    Loading attendee details...
                  </div>
                ) : attendeesList.length === 0 ? (
                  <div className="py-8 text-center text-slate-500 text-xs">
                    No citizens or vendors have registered for this camp yet.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {attendeesList.map((att, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between flex-wrap gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{att.name}</div>
                          <div className="text-slate-500">
                            {att.email} {att.phone ? `• ${att.phone}` : ''}
                          </div>
                          {(att.age || att.gender || att.bloodGroup) && (
                            <div className="text-[11px] text-slate-600 mt-0.5">
                              {att.age ? `Age: ${att.age} ` : ''}
                              {att.gender ? `• Gender: ${att.gender} ` : ''}
                              {att.bloodGroup ? `• Blood Group: ${att.bloodGroup}` : ''}
                            </div>
                          )}
                          {att.notes && (
                            <div className="text-[11px] text-slate-500 italic mt-0.5">
                              Note: {att.notes}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="capitalize px-2 py-0.5 rounded font-bold text-[11px] bg-white border border-slate-200 text-slate-700">
                            {att.role}
                          </span>
                          {att.village && (
                            <span className="text-[11px] text-slate-500">{att.village}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between flex-shrink-0">
                <span className="text-xs font-bold text-slate-600">
                  Total Registrations: {attendeesList.length}
                </span>
                <button
                  type="button"
                  className="btn-secondary py-1.5 px-4 text-xs"
                  onClick={() => setAttendeeModalEvent(null)}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: Register For Camp Form (Citizens & Vendors) */}
      <AnimatePresence>
        {registeringEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setRegisteringEvent(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              className="modal-card max-w-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <ClipboardList size={20} className="text-emerald-600" />
                  <h3 className="text-xl font-bold">Camp Registration Form</h3>
                </div>
                <button
                  type="button"
                  className="modal-close-btn static"
                  aria-label="Close modal"
                  onClick={() => setRegisteringEvent(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900">
                <div className="font-bold text-sm text-emerald-950 mb-0.5">{registeringEvent.title}</div>
                <div className="text-emerald-800">
                  📅 {registeringEvent.date} {registeringEvent.time ? `• ⏰ ${registeringEvent.time}` : ''}
                </div>
                <div className="text-emerald-800 mt-0.5">
                  📍 {registeringEvent.venue}
                </div>
                {registeringEvent.entryFee > 0 ? (
                  <div className="mt-2 pt-2 border-t border-emerald-200 font-bold text-amber-900 flex items-center gap-1.5">
                    <Banknote size={15} className="text-amber-700" />
                    <span>
                      Fee: <strong>₹{registeringEvent.entryFee}</strong> — Pay on site (Cash/UPI at venue entry). No advance payment needed!
                    </span>
                  </div>
                ) : (
                  <div className="mt-2 pt-2 border-t border-emerald-200 font-bold text-emerald-700">
                    ✓ Free Camp Entry
                  </div>
                )}
                <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
                  <AlertTriangle size={12} className="text-amber-600" />
                  <span>Cancellation is permitted up to 24 hours prior to camp commencement.</span>
                </div>
              </div>

              <form onSubmit={handleSubmitRegistration} className="flex flex-col gap-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Your full name"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Village / Mohalla
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Rampur Main"
                      value={regVillage}
                      onChange={(e) => setRegVillage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Age
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      placeholder="e.g. 34"
                      value={regAge}
                      onChange={(e) => setRegAge(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Gender
                    </label>
                    <select
                      value={regGender}
                      onChange={(e) => setRegGender(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Blood Group
                    </label>
                    <select
                      value={regBloodGroup}
                      onChange={(e) => setRegBloodGroup(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="">Select (Optional)</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Special Health Notes / Symptoms (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Diabetic checkup, BP check, donor registration note..."
                    value={regNotes}
                    onChange={(e) => setRegNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 mt-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setRegisteringEvent(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReg}
                    className="btn-primary bg-emerald-700 hover:bg-emerald-800"
                  >
                    {isSubmittingReg
                      ? 'Submitting...'
                      : registeringEvent.entryFee > 0
                      ? `Confirm & Pay ₹${registeringEvent.entryFee} On Site`
                      : 'Confirm Registration (Free)'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
