import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { fetchUserOrdersApi, updateOrderStatusApi } from '../../services/api';
import {
  Package,
  CheckCircle2,
  Truck,
  ChefHat,
  Phone,
  MapPin,
  RefreshCw,
  MessageSquare,
  ShoppingBag,
  ChevronDown,
  AlertCircle,
  LogIn,
  FileText,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const STATUS_STEPS = [
  { key: 'Placed', label: 'Placed' },
  { key: 'Accepted', label: 'Accepted' },
  { key: 'Preparing', label: 'Preparing' },
  { key: 'Out for Delivery', label: 'Out for Delivery' },
  { key: 'Delivered', label: 'Delivered' },
];

const getStepIndex = (status) => {
  const idx = STATUS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
};

export const OrdersView = () => {
  const { currentUser, setActiveTab, setIsAuthModalOpen, orderRefreshKey, showToast, refreshOrders } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [filter, setFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState({});
  const [cancellingId, setCancellingId] = useState(null);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancellingId(orderId);
    const res = await updateOrderStatusApi(orderId, 'Cancelled', 'Cancelled by customer');
    setCancellingId(null);
    if (res.success) {
      showToast('Order cancelled.');
      refreshOrders();
    } else {
      showToast(res.message || 'Failed to cancel order.', 'error');
    }
  };

  const loadOrders = useCallback(async () => {
    if (!currentUser?.email) {
      setOrders([]);
      setErrorMsg('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    const res = await fetchUserOrdersApi(currentUser.email);
    setLoading(false);

    if (res.success) {
      setOrders(res.orders);
    } else {
      setOrders([]);
      setErrorMsg(res.message || 'Unable to load your orders.');
    }
  }, [currentUser?.email]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, orderRefreshKey]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredOrders = orders.filter((o) => {
    if (filter === 'active') return o.status !== 'Delivered' && o.status !== 'Cancelled';
    if (filter === 'delivered') return o.status === 'Delivered';
    return true;
  });

  if (!currentUser) {
    return (
      <div className="py-12">
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 max-w-md mx-auto shadow-sm">
          <Truck size={44} className="text-primary mx-auto mb-3" />
          <h3 className="text-xl font-bold text-slate-900 mb-1.5">Sign in to view your orders</h3>
          <p className="text-sm text-slate-500 mb-5">
            Track active deliveries, view itemized bills, and review your past orders.
          </p>
          <button
            type="button"
            className="btn-primary mx-auto"
            onClick={() => setIsAuthModalOpen(true)}
          >
            <LogIn size={16} />
            <span>Sign In</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 pb-14">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary flex items-center justify-center">
              <Truck size={20} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">My Orders &amp; Deliveries</h2>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Live order progress and itemized delivery summaries for {currentUser.name}.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={loadOrders}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="filter-tabs-row mb-6">
        <button
          type="button"
          className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All Orders ({orders.length})
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'active' ? 'active' : ''}`}
          onClick={() => setFilter('active')}
        >
          Active ({orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length})
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'delivered' ? 'active' : ''}`}
          onClick={() => setFilter('delivered')}
        >
          Delivered ({orders.filter((o) => o.status === 'Delivered').length})
        </button>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={loadOrders} className="btn-secondary text-xs py-1.5 px-3">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-400">
          <RefreshCw size={28} className="animate-spin mx-auto mb-3" />
          <p className="text-sm">Loading your orders...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 max-w-lg mx-auto">
          <ShoppingBag size={44} className="text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold mb-1.5">No orders found</h3>
          <p className="text-slate-500 text-sm mb-5">
            Browse verified local stores in the marketplace to place your first order.
          </p>
          <button
            type="button"
            className="btn-primary mx-auto"
            onClick={() => setActiveTab('marketplace')}
          >
            Explore Marketplace
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredOrders.map((order) => {
            const currentStepIdx = getStepIndex(order.status);
            const isExpanded = Boolean(expandedIds[order.id]);

            return (
              <motion.div
                key={order.id}
                layout
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
              >
                {/* Top Summary */}
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3 bg-slate-50">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-extrabold text-xs bg-slate-900 text-white px-2.5 py-1 rounded-md tracking-wide">
                      {order.orderNumber || order.id}
                    </span>
                    <div>
                      <h4 className="text-base font-bold text-slate-900">{order.storeName}</h4>
                      {order.createdAt && (
                        <div className="text-xs text-slate-500">
                          {new Date(order.createdAt).toLocaleDateString()} at{' '}
                          {new Date(order.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        order.status === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : order.status === 'Cancelled'
                          ? 'bg-red-100 text-red-800'
                          : order.status === 'Out for Delivery'
                          ? 'bg-violet-100 text-violet-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      • {order.status}
                    </span>
                    <span className="font-extrabold text-base text-slate-900">
                      ₹{order.totalAmount}
                    </span>
                  </div>
                </div>

                {/* Progress Stepper */}
                {order.status !== 'Cancelled' && (
                  <div className="px-5 py-5 border-b border-slate-100">
                    <div className="grid grid-cols-5 gap-2 relative">
                      {STATUS_STEPS.map((step, idx) => {
                        const isCompleted = idx <= currentStepIdx;
                        const isCurrent = idx === currentStepIdx;

                        return (
                          <div
                            key={step.key}
                            className="flex flex-col items-center text-center relative"
                          >
                            {idx > 0 && (
                              <div
                                className="absolute top-4 right-1/2 w-full h-1 z-[1]"
                                style={{
                                  background:
                                    idx <= currentStepIdx ? 'var(--primary)' : 'var(--slate-200)',
                                }}
                              />
                            )}
                            <div
                              className="w-8 h-8 rounded-full flex items-center justify-center z-[2] transition-all"
                              style={{
                                background: isCurrent
                                  ? 'var(--primary)'
                                  : isCompleted
                                  ? 'var(--emerald-600)'
                                  : 'var(--slate-100)',
                                color: isCompleted ? '#ffffff' : 'var(--slate-400)',
                                boxShadow: isCurrent ? '0 0 0 4px var(--primary-100)' : 'none',
                              }}
                            >
                              {isCompleted && !isCurrent ? (
                                <CheckCircle2 size={16} />
                              ) : idx === 0 ? (
                                <Package size={15} />
                              ) : idx === 1 ? (
                                <CheckCircle2 size={15} />
                              ) : idx === 2 ? (
                                <ChefHat size={15} />
                              ) : idx === 3 ? (
                                <Truck size={15} />
                              ) : (
                                <CheckCircle2 size={15} />
                              )}
                            </div>
                            <div
                              className={`mt-2 text-[11px] sm:text-xs ${
                                isCurrent
                                  ? 'font-extrabold text-primary'
                                  : isCompleted
                                  ? 'font-bold text-slate-900'
                                  : 'font-medium text-slate-400'
                              }`}
                            >
                              {step.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Toggle Details Bar */}
                <div className="px-5 py-3 flex items-center justify-between flex-wrap gap-2 bg-white">
                  <span className="text-xs text-slate-500">
                    {order.items?.length || 0} item(s) • {order.paymentMethod}
                  </span>
                  <div className="flex items-center gap-2">
                    {order.status === 'Placed' && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => handleCancelOrder(order.id)}
                        className="btn-secondary py-1 px-2.5 text-xs text-red-600 hover:bg-red-50 border-red-200"
                      >
                        Cancel Order
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleExpand(order.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-primary-50 hover:text-primary px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'View Order Details'}</span>
                      <motion.span
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="inline-flex"
                      >
                        <ChevronDown size={14} />
                      </motion.span>
                    </button>
                  </div>
                </div>

                {/* Expandable Details Section */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden border-t border-slate-100 bg-slate-50/70"
                    >
                      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Ordered Items */}
                        <div>
                          <h5 className="text-xs font-extrabold text-slate-400 uppercase mb-3">
                            Ordered Items
                          </h5>
                          <div className="flex flex-col gap-2.5 bg-white p-3.5 rounded-xl border border-slate-200">
                            {order.items?.map((item, i) => (
                              <div
                                key={i}
                                className="flex items-center justify-between gap-3 text-sm"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {item.image && (
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-9 h-9 rounded-md object-cover flex-shrink-0"
                                    />
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-800 truncate">
                                      {item.name}
                                    </div>
                                    <div className="text-xs text-slate-400">
                                      Qty: {item.quantity}
                                      {item.unit ? ` • ${item.unit}` : ''}
                                    </div>
                                  </div>
                                </div>
                                <span className="font-bold text-slate-900 flex-shrink-0">
                                  ₹{item.price * item.quantity}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Delivery & Notification Details */}
                        <div className="space-y-3">
                          <h5 className="text-xs font-extrabold text-slate-400 uppercase">
                            Delivery &amp; Payment
                          </h5>
                          <div className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-2 text-xs text-slate-600">
                            <div className="flex items-start gap-2">
                              <MapPin size={14} className="text-primary flex-shrink-0 mt-0.5" />
                              <span>
                                <strong className="text-slate-800">{order.customer?.address}</strong>
                                {order.customer?.village ? ` (${order.customer.village})` : ''}
                              </span>
                            </div>
                            {order.customer?.phone && (
                              <div className="flex items-center gap-2">
                                <Phone size={13} className="text-slate-400" />
                                <span>{order.customer.phone}</span>
                              </div>
                            )}
                            {order.prescriptionUrl && (
                              <div className="flex items-center gap-2">
                                <FileText size={13} className="text-emerald-600" />
                                <a
                                  href={order.prescriptionUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-primary font-semibold hover:underline"
                                >
                                  View Attached Prescription
                                </a>
                              </div>
                            )}
                            <div className="pt-2 border-t border-slate-100 flex justify-between">
                              <span>Payment Status:</span>
                              <strong className="text-slate-900">
                                {order.paymentMethod} ({order.paymentStatus || 'Pending'})
                              </strong>
                            </div>
                          </div>

                          {order.smsNotification?.lastMessage && (
                            <div className="bg-slate-900 rounded-xl p-3.5 text-slate-100 text-xs space-y-1">
                              <div className="flex items-center gap-1.5 text-sky-400 font-bold">
                                <MessageSquare size={12} />
                                <span>Latest Order Alert</span>
                              </div>
                              <div className="text-slate-300">
                                &ldquo;{order.smsNotification.lastMessage}&rdquo;
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
