import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Clock, Phone, MapPin, UserCheck, Volume2 } from 'lucide-react';

export default function ExpandableTicketCard({ ticket }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const ticketId = ticket.ticketId || ticket.id;
  const dateFormatted =
    ticket.date ||
    (ticket.createdAt
      ? new Date(ticket.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : '');
  const fullDescription = ticket.fullDescription || ticket.description;
  const loggedBy = ticket.loggedBy || ticket.citizenName;
  const officer = ticket.officer || ticket.assignedOfficer;

  const isResolved = ticket.status === 'Resolved';
  const isInProgress = ticket.status === 'In Progress';
  const stages = Array.isArray(ticket.stages) && ticket.stages.length > 0 ? ticket.stages : null;

  return (
    <motion.div
      layout
      transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
      className={`rounded-2xl border transition-all duration-200 bg-white ${
        isExpanded
          ? 'border-orange-500 shadow-md ring-1 ring-orange-500/20'
          : 'border-slate-200 hover:border-orange-300 hover:shadow-sm'
      }`}
    >
      {/* Header Toggle */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className="w-full text-left p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 select-none"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            {ticketId && (
              <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                {ticketId}
              </span>
            )}
            <span className="text-xs font-semibold text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
              {ticket.category}
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                isResolved
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : isInProgress
                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              • {ticket.status}
            </span>
            {ticket.priority && (
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                  ticket.priority === 'Critical'
                    ? 'bg-red-50 text-red-600 border-red-200'
                    : ticket.priority === 'High'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {ticket.priority} Priority
              </span>
            )}
          </div>

          <h3 className="text-base font-bold text-slate-900">{ticket.title}</h3>

          <div className="flex items-center gap-3 text-xs text-slate-500 mt-1.5 flex-wrap">
            {ticket.location && (
              <span className="flex items-center gap-1">
                <MapPin size={12} className="text-slate-400" />
                {ticket.location}
              </span>
            )}
            {ticket.affectedCount ? (
              <span>• {ticket.affectedCount} Families Affected</span>
            ) : null}
            {dateFormatted && (
              <span className="flex items-center gap-1">
                <Clock size={12} /> {dateFormatted}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end flex-shrink-0">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-orange-50 hover:text-orange-700 px-3.5 py-2 rounded-xl transition-colors">
            <span>{isExpanded ? 'Hide Details' : 'More Info'}</span>
            <motion.span
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.22 }}
              className="inline-flex"
            >
              <ChevronDown size={15} />
            </motion.span>
          </span>
        </div>
      </button>

      {/* Animated Expanded Details */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="content"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-slate-100 bg-slate-50/70"
          >
            <div className="p-5 space-y-4">
              {/* Description & Metadata */}
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-500 tracking-wider uppercase">
                    Grievance Details
                  </span>
                  {ticket.slaTarget && (
                    <span className="text-xs text-slate-500 font-medium">
                      SLA Target: <strong>{ticket.slaTarget}</strong>
                    </span>
                  )}
                </div>
                {fullDescription && (
                  <p className="text-sm text-slate-700 leading-relaxed">{fullDescription}</p>
                )}

                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  {loggedBy && (
                    <span className="flex items-center gap-1.5 font-medium">
                      <UserCheck size={14} className="text-slate-400" /> Logged by:{' '}
                      <strong>{loggedBy}</strong>
                    </span>
                  )}
                  {officer && (
                    <span>
                      Assigned Officer: <strong className="text-orange-700">{officer}</strong>
                    </span>
                  )}
                  {ticket.village && (
                    <span>
                      Area: <strong>{ticket.village}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Resolution Pipeline Stages (when present) */}
              {stages && (
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                    Resolution Pipeline
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {stages.map((stg, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-lg border text-center ${
                          stg.completed
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                            : stg.current
                            ? 'bg-orange-50 border-orange-300 text-orange-900 ring-1 ring-orange-400/30'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <div className="font-bold text-xs">{stg.label}</div>
                        {stg.time && <div className="text-[11px] mt-0.5">{stg.time}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Evidence & Voice Note (only rendered when actually present on the ticket) */}
              {(ticket.evidenceImage || ticket.voiceNoteUrl || ticket.voiceNoteText || ticket.gpsCoordinates) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(ticket.voiceNoteUrl || ticket.voiceNoteText) && (
                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center gap-2">
                        <Volume2 size={16} className="text-orange-600" />
                        <span className="text-xs font-bold text-slate-800">Field Staff Note</span>
                      </div>
                      {ticket.voiceNoteUrl && (
                        <audio controls src={ticket.voiceNoteUrl} className="w-full h-9" />
                      )}
                      {ticket.voiceNoteText && (
                        <p className="text-xs text-slate-600 italic">&ldquo;{ticket.voiceNoteText}&rdquo;</p>
                      )}
                    </div>
                  )}

                  {(ticket.evidenceImage || ticket.gpsCoordinates) && (
                    <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-3">
                      {ticket.evidenceImage && (
                        <img
                          src={ticket.evidenceImage}
                          alt="Grievance evidence"
                          className="w-24 h-20 object-cover rounded-lg border border-slate-200 flex-shrink-0"
                        />
                      )}
                      <div>
                        {ticket.gpsCoordinates && (
                          <>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block">
                              Location Coordinates
                            </span>
                            <p className="text-xs font-mono text-slate-600 mt-1">
                              {ticket.gpsCoordinates}
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Direct Call Link (only if officerPhone exists) */}
              {ticket.officerPhone && (
                <div className="flex items-center justify-end">
                  <a
                    href={`tel:${ticket.officerPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors"
                  >
                    <Phone size={14} />
                    <span>Call {officer || 'Assigned Officer'}</span>
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

