import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { fetchComplaints, postComplaint } from '../../services/api';
import ExpandableTicketCard from './ExpandableTicketCard';
import {
  CheckCircle2,
  PlusCircle,
  Send,
  ShieldAlert,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CATEGORIES = [
  'All',
  'Water Supply',
  'Electricity',
  'Roads & Transport',
  'Sanitation & Waste',
  'Healthcare',
];

export const ComplaintSection = () => {
  const { selectedVillage, currentUser, showToast, triggerSmsAlert } = useApp();

  const [complaints, setComplaints] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Water Supply');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [villageInput, setVillageInput] = useState('');
  const [priority, setPriority] = useState('High');
  const [citizenName, setCitizenName] = useState('');
  const [citizenPhone, setCitizenPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setCitizenName((prev) => prev || currentUser?.name || '');
    setCitizenPhone((prev) => prev || currentUser?.phone || '');
    setVillageInput((prev) => prev || selectedVillage || currentUser?.village || '');
  }, [currentUser, selectedVillage]);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const res = await fetchComplaints(selectedFilter, selectedCategoryFilter, selectedVillage);
    setLoading(false);

    if (res.success) {
      setComplaints(res.complaints);
    } else {
      setComplaints([]);
      setErrorMsg(res.message || 'Unable to load civic complaints.');
    }
  }, [selectedFilter, selectedCategoryFilter, selectedVillage]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !location.trim() || !citizenPhone.trim()) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    setIsSubmitting(true);
    const payload = {
      title: title.trim(),
      category,
      description: description.trim(),
      location: location.trim(),
      priority,
      village: villageInput.trim() || selectedVillage || '',
      citizenName: citizenName.trim() || 'Resident',
      citizenPhone: citizenPhone.trim(),
    };

    const res = await postComplaint(payload);
    setIsSubmitting(false);

    if (res.success) {
      showToast('Grievance logged successfully!');
      const createdId = res.complaint?.ticketId || res.complaint?.id || '';
      triggerSmsAlert({
        phone: citizenPhone.trim(),
        title: 'Grievance Registered',
        message: createdId
          ? `Grievance #${createdId} ("${title.trim()}") has been registered.`
          : `Your grievance "${title.trim()}" has been registered.`,
      });
      setShowSubmitModal(false);
      setTitle('');
      setDescription('');
      setLocation('');
      loadComplaints();
    } else {
      showToast(res.message || 'Failed to submit complaint.', 'error');
    }
  };

  // Real computed metrics from API data
  const totalCount = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const criticalCount = complaints.filter(
    (c) => (c.priority === 'Critical' || c.priority === 'High') && c.status !== 'Resolved'
  ).length;
  const resolutionPercentage =
    totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;

  return (
    <div className="my-6 mb-14">
      {/* Real Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-400 uppercase mb-1">
            Total Issues
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{totalCount}</div>
          <div className="text-xs text-slate-500 mt-1">Matching current filter</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-400 uppercase mb-1">
            Resolved
          </div>
          <div className="text-3xl font-extrabold text-emerald-600">
            {resolvedCount}{' '}
            <span className="text-base font-bold">({resolutionPercentage}%)</span>
          </div>
          <div className="text-xs text-emerald-700 mt-1">Completed grievances</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-400 uppercase mb-1">
            In Progress
          </div>
          <div className="text-3xl font-extrabold text-sky-600">{inProgressCount}</div>
          <div className="text-xs text-slate-500 mt-1">Active field inspection</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-400 uppercase mb-1">
            Open High / Critical
          </div>
          <div className="text-3xl font-extrabold text-red-600">{criticalCount}</div>
          <div className="text-xs text-red-700 mt-1">Pending urgent resolution</div>
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl p-7 sm:p-9 text-white flex items-center justify-between flex-wrap gap-6 mb-8">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/40 text-amber-100 px-3 py-1 rounded-full text-xs font-bold mb-3">
            <ShieldAlert size={14} className="text-amber-400" />
            <span>Public Accountability Ledger</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
            Panchayat Samadhan Desk
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            {selectedVillage ? `${selectedVillage} — ` : ''}Log infrastructure issues, inspect
            resolution stages, and monitor department follow-ups transparently.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary px-5 py-3 text-sm"
          onClick={() => setShowSubmitModal(true)}
        >
          <PlusCircle size={17} />
          <span>File New Grievance</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 mb-5 flex flex-col gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-extrabold text-slate-400 uppercase mr-1">
            Department:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full text-xs transition-colors ${
                selectedCategoryFilter === cat
                  ? 'font-bold bg-primary text-white'
                  : 'font-medium bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3 pt-2.5 border-t border-slate-100">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-extrabold text-slate-400 uppercase mr-1">Status:</span>
            {['All', 'Pending', 'In Progress', 'Resolved'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
                  selectedFilter === st
                    ? 'font-bold bg-slate-900 text-white'
                    : 'font-medium bg-transparent text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500 font-semibold">
            Showing <strong>{complaints.length}</strong> ticket(s)
            {selectedVillage ? (
              <>
                {' '}
                in <strong>{selectedVillage}</strong>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={loadComplaints} className="btn-secondary text-xs py-1.5 px-3">
            Retry
          </button>
        </div>
      )}

      {/* Tickets List */}
      {loading ? (
        <div className="py-12 text-center text-slate-400 text-sm">
          <RefreshCw size={26} className="animate-spin mx-auto mb-2" />
          Loading civic grievances...
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
          <CheckCircle2 size={40} className="text-emerald-600 mx-auto mb-3" />
          <h4 className="text-lg font-bold mb-1">No grievances found</h4>
          <p className="text-slate-500 text-sm">
            No complaints match your current filters.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {complaints.map((ticket) => (
            <ExpandableTicketCard key={ticket.id} ticket={ticket} />
          ))}
        </div>
      )}

      {/* Modal: Register Grievance */}
      <AnimatePresence>
        {showSubmitModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setShowSubmitModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ duration: 0.2 }}
              className="modal-card max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={20} className="text-primary" />
                  <h3 className="text-xl font-bold">File Civic Grievance</h3>
                </div>
                <button
                  type="button"
                  className="modal-close-btn static"
                  aria-label="Close modal"
                  onClick={() => setShowSubmitModal(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-slate-500 text-sm mb-5">
                Report water, electricity, road, sanitation, or healthcare issues to your local
                Panchayat department.
              </p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Problem Title / Subject *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Broken water pipeline near ward square"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Department / Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="Water Supply">Water Supply</option>
                      <option value="Electricity">Electricity</option>
                      <option value="Roads & Transport">Roads &amp; Transport</option>
                      <option value="Sanitation & Waste">Sanitation &amp; Waste</option>
                      <option value="Healthcare">Healthcare</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Urgency Priority *
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="Critical">Critical (Hazard / Cutoff)</option>
                      <option value="High">High (Multiple Households)</option>
                      <option value="Medium">Medium (General Repair)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      placeholder="Full name"
                      value={citizenName}
                      onChange={(e) => setCitizenName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      value={citizenPhone}
                      onChange={(e) => setCitizenPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Village / Panchayat
                    </label>
                    <input
                      type="text"
                      placeholder="Village or ward name"
                      value={villageInput}
                      onChange={(e) => setVillageInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Exact Location / Landmark *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ward number, street, or landmark"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Detailed Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe the issue, when it started, and any safety hazards..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-3 mt-1">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setShowSubmitModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={isSubmitting}>
                    <Send size={15} />
                    <span>{isSubmitting ? 'Submitting...' : 'Submit Grievance'}</span>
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
