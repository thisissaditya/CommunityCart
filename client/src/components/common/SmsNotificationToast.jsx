import React from 'react';
import { useApp } from '../../context/AppContext';
import { Bell, X, CheckCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const SmsNotificationToast = () => {
  const { smsAlert, setSmsAlert } = useApp();

  return (
    <AnimatePresence>
      {smsAlert && (
        <motion.div
          initial={{ opacity: 0, x: 40, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 40, scale: 0.96 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-20 right-6 z-[400] max-w-[380px] w-[calc(100vw-3rem)] bg-slate-900 text-slate-50 rounded-2xl shadow-2xl border border-slate-700 p-4 flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white">
                <Bell size={14} />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  {smsAlert.title || 'Community Alert'}
                </div>
                {smsAlert.phone && (
                  <div className="text-xs font-semibold text-sky-400">
                    To: {smsAlert.phone}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSmsAlert(null)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white p-1 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="bg-slate-800 rounded-lg px-3 py-2.5 text-xs leading-relaxed text-slate-200 border-l-4 border-primary">
            {smsAlert.message}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <CheckCheck size={13} className="text-emerald-500" />
              <span>Notification recorded</span>
            </span>
            <span>{smsAlert.timestamp}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
