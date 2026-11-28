import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { fetchPanchayatRequestsApi, updatePanchayatRequestApi } from '../../services/api';
import { ShieldCheck, UserCheck, UserX, Clock, RefreshCw } from 'lucide-react';

export const SarpanchApprovalsPanel = () => {
  const { showToast } = useApp();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    const res = await fetchPanchayatRequestsApi();
    setLoading(false);
    if (res.success) {
      setRequests(res.requests || []);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleAction = async (id, action) => {
    setProcessingId(id);
    const res = await updatePanchayatRequestApi(id, action);
    setProcessingId(null);
    if (res.success) {
      showToast(res.message || `Account ${action}d successfully.`);
      loadRequests();
    } else {
      showToast(res.message || 'Action failed.', 'error');
    }
  };

  const pendingRequests = requests.filter((r) => r.approvalStatus === 'pending');
  const resolvedRequests = requests.filter((r) => r.approvalStatus !== 'pending');

  return (
    <div className="data-table-card mb-8">
      <div className="table-header-row flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <ShieldCheck size={20} className="text-amber-600" />
            <span>Panchayat Membership Approvals (Sarpanch Portal)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Review and authorize administrative accounts requesting access to village management.
          </p>
        </div>
        <button
          type="button"
          onClick={loadRequests}
          disabled={loading}
          className="btn-secondary py-1.5 px-3 text-xs"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="py-8 text-center text-slate-400 text-xs">
          Loading membership requests...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pending Requests */}
          <div>
            <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Clock size={13} className="text-amber-600" />
              Pending Verification ({pendingRequests.length})
            </h4>

            {pendingRequests.length === 0 ? (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 text-center">
                No pending Panchayat registration requests awaiting your approval.
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {pendingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between flex-wrap gap-3"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{req.name}</div>
                      <div className="text-xs text-slate-600">
                        {req.email} {req.phone ? `• ${req.phone}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Area: {req.village || 'Rampur Panchayat'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={processingId === req.id}
                        onClick={() => handleAction(req.id, 'reject')}
                        className="btn-secondary py-1.5 px-3 text-xs text-red-700 border-red-200 hover:bg-red-50"
                      >
                        <UserX size={13} />
                        <span>Decline</span>
                      </button>
                      <button
                        type="button"
                        disabled={processingId === req.id}
                        onClick={() => handleAction(req.id, 'approve')}
                        className="btn-primary py-1.5 px-3 text-xs bg-emerald-700 hover:bg-emerald-800"
                      >
                        <UserCheck size={13} />
                        <span>Approve Account</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Past Approved / Rejected */}
          {resolvedRequests.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Panchayat Staff Roster ({resolvedRequests.length})
              </h4>
              <div className="overflow-x-auto">
                <table className="modern-table text-xs">
                  <thead>
                    <tr>
                      <th>Official Name</th>
                      <th>Email / Mobile</th>
                      <th>Village</th>
                      <th>Designation</th>
                      <th>Approval Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resolvedRequests.map((r) => (
                      <tr key={r.id}>
                        <td className="font-bold text-slate-900">{r.name}</td>
                        <td>{r.email}</td>
                        <td>{r.village || 'Rampur Panchayat'}</td>
                        <td>
                          {r.isSarpanch ? (
                            <span className="font-extrabold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                              Sarpanch
                            </span>
                          ) : (
                            <span className="text-slate-600">Panchayat Member</span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${
                              r.approvalStatus === 'approved' ? 'resolved' : 'critical'
                            }`}
                          >
                            {r.approvalStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
