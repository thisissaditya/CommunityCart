import React, { useState } from 'react';
import {
  Truck,
  Check,
  ChefHat,
  CheckCircle2,
  MapPin,
  Phone,
  ChevronDown,
  FileText,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const VendorOrdersPanel = ({ orders, onUpdateOrderStatus, updatingOrderId }) => {
  const [expandedIds, setExpandedIds] = useState({});
  const activeCount = orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
  ).length;

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="data-table-card mb-8">
      <div className="table-header-row">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Truck size={20} className="text-primary" />
            <span>Orders Pipeline &amp; Dispatch</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Accept incoming orders, update preparation status, and track deliveries
          </p>
        </div>
        <span className="text-xs font-bold text-slate-600">{activeCount} active</span>
      </div>

      <div className="flex flex-col gap-3">
        {orders.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No orders found for this view.
          </div>
        ) : (
          orders.map((ord) => {
            const isExpanded = Boolean(expandedIds[ord.id]);
            const isUpdating = updatingOrderId === ord.id;

            return (
              <motion.div
                key={ord.id}
                layout
                className="bg-slate-50 rounded-2xl border border-slate-200 p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-extrabold text-xs bg-slate-900 text-white px-2.5 py-1 rounded-md">
                      {ord.orderNumber || ord.id}
                    </span>
                    <strong className="text-sm text-slate-900">
                      {ord.customer?.name || 'Customer'}
                    </strong>
                    {ord.storeName && (
                      <span className="text-xs text-slate-500">• {ord.storeName}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                        ord.status === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ord.status === 'Out for Delivery'
                          ? 'bg-violet-100 text-violet-800'
                          : ord.status === 'Cancelled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      • {ord.status}
                    </span>
                    <strong className="text-base text-slate-900">₹{ord.totalAmount}</strong>
                  </div>
                </div>

                {/* Actions + More Info toggle */}
                <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => toggleExpand(ord.id)}
                    aria-expanded={isExpanded}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-primary transition-colors"
                  >
                    <span>
                      {isExpanded ? 'Hide order details' : `More info (${ord.items?.length || 0} items)`}
                    </span>
                    <motion.span
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="inline-flex"
                    >
                      <ChevronDown size={14} />
                    </motion.span>
                  </button>

                  <div className="flex gap-2">
                    {ord.status === 'Placed' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        className="btn-primary py-1.5 px-3 text-xs"
                        onClick={() => onUpdateOrderStatus(ord.id, 'Accepted')}
                      >
                        <Check size={13} /> Accept Order
                      </button>
                    )}
                    {ord.status === 'Accepted' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        className="btn-primary py-1.5 px-3 text-xs bg-sky-600"
                        onClick={() => onUpdateOrderStatus(ord.id, 'Preparing')}
                      >
                        <ChefHat size={13} /> Start Preparing
                      </button>
                    )}
                    {ord.status === 'Preparing' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        className="btn-primary py-1.5 px-3 text-xs bg-violet-600"
                        onClick={() => onUpdateOrderStatus(ord.id, 'Out for Delivery')}
                      >
                        <Truck size={13} /> Out for Delivery
                      </button>
                    )}
                    {ord.status === 'Out for Delivery' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        className="btn-primary py-1.5 px-3 text-xs bg-emerald-600"
                        onClick={() => onUpdateOrderStatus(ord.id, 'Delivered')}
                      >
                        <CheckCircle2 size={13} /> Mark Delivered
                      </button>
                    )}
                  </div>
                </div>

                {/* Animated Expandable Order Details */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pt-2 space-y-2.5">
                        <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                          <div className="flex items-center gap-1.5">
                            <MapPin size={14} className="text-primary flex-shrink-0" />
                            <span>
                              {ord.customer?.address}
                              {ord.customer?.village ? `, ${ord.customer.village}` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            {ord.customer?.phone && (
                              <span className="flex items-center gap-1 text-slate-500">
                                <Phone size={12} /> {ord.customer.phone}
                              </span>
                            )}
                            <span className="font-semibold text-slate-700">
                              {ord.paymentMethod}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {ord.items?.map((it, i) => (
                            <span
                              key={i}
                              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700"
                            >
                              {it.quantity}x {it.name} (₹{it.price * it.quantity})
                            </span>
                          ))}
                        </div>

                        {ord.prescriptionUrl && (
                          <div className="text-xs flex items-center gap-1.5">
                            <FileText size={13} className="text-emerald-600" />
                            <a
                              href={ord.prescriptionUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary font-semibold hover:underline"
                            >
                              View Customer Prescription
                            </a>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};
