import React, { useState } from 'react';
import { Check, Clock, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const ComplaintsOversightPanel = ({ complaints, onUpdateStatus }) => {
  const [expandedId, setExpandedId] = useState(null);

  return (
    <div className="data-table-card">
      <div className="table-header-row">
        <div>
          <h3 className="text-lg font-bold">Civic Grievance Oversight</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Update public complaint statuses and notify citizens
          </p>
        </div>
      </div>

      {complaints.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400">
          No civic complaints logged yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Grievance Subject</th>
                <th>Category</th>
                <th>Location</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => {
                const isExpanded = expandedId === c.id;
                return (
                  <React.Fragment key={c.id}>
                    <tr>
                      <td>
                        <div className="font-bold text-slate-900">{c.title}</div>
                        <div className="text-xs text-slate-400">
                          {c.citizenName || 'Resident'}
                          {c.citizenPhone ? ` (${c.citizenPhone})` : ''}
                        </div>
                        {c.description && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : c.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary mt-1 hover:underline"
                          >
                            <span>{isExpanded ? 'Hide note' : 'View details'}</span>
                            <ChevronDown
                              size={12}
                              className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            />
                          </button>
                        )}
                      </td>
                      <td>{c.category}</td>
                      <td>{c.location}</td>
                      <td>
                        <span
                          className={`font-bold ${
                            c.priority === 'Critical' ? 'text-red-600' : 'text-slate-700'
                          }`}
                        >
                          {c.priority}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${c.status?.toLowerCase().replace(' ', '-')}`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-1.5">
                          {c.status !== 'Resolved' && (
                            <button
                              type="button"
                              className="btn-secondary py-1 px-2.5 text-xs text-emerald-700"
                              onClick={() => onUpdateStatus(c.id, 'Resolved')}
                            >
                              <Check size={13} /> Resolve
                            </button>
                          )}
                          {c.status === 'Pending' && (
                            <button
                              type="button"
                              className="btn-secondary py-1 px-2.5 text-xs text-blue-700"
                              onClick={() => onUpdateStatus(c.id, 'In Progress')}
                            >
                              <Clock size={13} /> In Progress
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    <AnimatePresence>
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} className="bg-slate-50 py-3 px-4">
                            <motion.div
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              className="text-xs text-slate-600 leading-relaxed"
                            >
                              <strong className="text-slate-800">Description:</strong> {c.description}
                            </motion.div>
                          </td>
                        </tr>
                      )}
                    </AnimatePresence>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
