import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { fetchEmergencyContacts, triggerSOSApi } from '../../services/api';
import { PhoneCall, X, ShieldAlert, CheckCircle, Radio, AlertCircle, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const EmergencyModal = () => {
  const { isEmergencyModalOpen, setIsEmergencyModalOpen, selectedVillage, currentUser, showToast } =
    useApp();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sosDispatched, setSosDispatched] = useState(false);
  const [submittingSos, setSubmittingSos] = useState(false);
  const [sosType, setSosType] = useState('Medical (Ambulance 108)');
  const [contactPhone, setContactPhone] = useState('');
  const [locationText, setLocationText] = useState('');

  useEffect(() => {
    setContactPhone((prev) => prev || currentUser?.phone || '');
    setLocationText((prev) => prev || selectedVillage || currentUser?.village || '');
  }, [currentUser, selectedVillage]);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const res = await fetchEmergencyContacts(selectedVillage);
    setLoading(false);

    if (res.success) {
      setContacts(res.contacts);
    } else {
      setContacts([]);
      setErrorMsg(res.message || 'Unable to load emergency directory.');
    }
  }, [selectedVillage]);

  useEffect(() => {
    if (isEmergencyModalOpen) {
      loadContacts();
    }
  }, [isEmergencyModalOpen, loadContacts]);

  const handleBroadcastSOS = async () => {
    if (!contactPhone.trim()) {
      showToast('Please enter a callback mobile number for responders.', 'error');
      return;
    }

    setSubmittingSos(true);
    const res = await triggerSOSApi({
      citizenName: currentUser?.name || 'Resident',
      phone: contactPhone.trim(),
      location: locationText.trim() || selectedVillage || 'Unspecified location',
      serviceType: sosType,
    });
    setSubmittingSos(false);

    if (res.success) {
      setSosDispatched(true);
      showToast('Emergency SOS transmitted to local responders.');
      setTimeout(() => {
        setSosDispatched(false);
        setIsEmergencyModalOpen(false);
      }, 3000);
    } else {
      showToast(res.message || 'Failed to transmit SOS. Call 108 or 112 directly.', 'error');
    }
  };

  return (
    <AnimatePresence>
      {isEmergencyModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="modal-overlay"
          onClick={() => setIsEmergencyModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.2 }}
            className="modal-card max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              aria-label="Close emergency helpdesk"
              onClick={() => setIsEmergencyModalOpen(false)}
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-red-600">24/7 Emergency Helpdesk</h3>
                <div className="text-xs text-slate-500">
                  Direct helpline dial directory &amp; distress dispatch
                </div>
              </div>
            </div>

            {sosDispatched ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-7 text-center my-5">
                <CheckCircle size={40} className="text-emerald-600 mx-auto mb-3" />
                <h4 className="text-emerald-900 font-bold text-lg mb-1">
                  Distress Broadcast Sent
                </h4>
                <p className="text-emerald-700 text-sm">
                  Local responders in{' '}
                  <strong>{locationText || selectedVillage || 'your area'}</strong> have been
                  notified.
                </p>
              </div>
            ) : (
              <>
                {/* SOS Broadcast Box */}
                <div className="bg-gradient-to-br from-red-900 to-red-800 text-white rounded-2xl p-5 my-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Radio size={17} className="text-red-300" />
                    <span className="font-extrabold text-sm">One-Touch Emergency Broadcast</span>
                  </div>
                  <p className="text-xs text-red-100 leading-relaxed">
                    Transmits your service area and callback number to the local emergency desk.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Callback phone number *"
                      className="px-3 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900"
                    />
                    <input
                      type="text"
                      value={locationText}
                      onChange={(e) => setLocationText(e.target.value)}
                      placeholder="Village / Ward landmark"
                      className="px-3 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900"
                    />
                  </div>

                  <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                    <select
                      value={sosType}
                      onChange={(e) => setSosType(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900"
                    >
                      <option value="Medical (Ambulance 108)">
                        Medical Emergency (Ambulance 108)
                      </option>
                      <option value="Police / Law & Order (112)">
                        Police / Protection (112)
                      </option>
                      <option value="Fire / Natural Hazard (101)">
                        Fire / Hazard Disaster (101)
                      </option>
                      <option value="Gram Panchayat Security Helpdesk">
                        Panchayat Security Helpdesk
                      </option>
                    </select>

                    <button
                      type="button"
                      className="btn-sos-header px-5 py-2 text-xs"
                      onClick={handleBroadcastSOS}
                      disabled={submittingSos}
                    >
                      {submittingSos ? 'SENDING...' : 'TRANSMIT SOS'}
                    </button>
                  </div>
                </div>

                {/* Direct Dial Directory */}
                <div className="text-xs font-extrabold text-slate-700 uppercase mb-3">
                  Direct Helpline Directory
                </div>

                {errorMsg ? (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3 text-xs text-red-800">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle size={15} /> {errorMsg}
                    </span>
                    <button
                      type="button"
                      onClick={loadContacts}
                      className="btn-secondary text-xs py-1 px-2.5"
                    >
                      Retry
                    </button>
                  </div>
                ) : loading ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-1.5" />
                    Loading contacts...
                  </div>
                ) : contacts.length === 0 ? (
                  <div className="py-5 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                    No local directory contacts returned. For immediate help, dial{' '}
                    <strong>108</strong> (Ambulance) or <strong>112</strong> (Police).
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {contacts.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-white gap-3"
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900">{c.title}</div>
                          {c.description && (
                            <div className="text-xs text-slate-500">{c.description}</div>
                          )}
                        </div>

                        {c.number && (
                          <a
                            href={`tel:${String(c.number).replace(/\s+/g, '')}`}
                            className="btn-primary py-1.5 px-3.5 text-xs bg-slate-900 whitespace-nowrap"
                          >
                            <PhoneCall size={13} />
                            <span>{c.number}</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
