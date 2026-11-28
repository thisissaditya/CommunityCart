import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  fetchProducts,
  fetchComplaints,
  createProductApi,
  bulkImportProductsApi,
  fetchAllOrdersApi,
  fetchVendorOrdersApi,
  updateOrderStatusApi,
  updateComplaintStatusApi,
  toggleProductStockApi,
} from '../../services/api';
import {
  TrendingUp,
  Package,
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  Truck,
  ShieldAlert,
  LogIn,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { VendorOrdersPanel } from './VendorOrdersPanel';
import { InventoryPanel } from './InventoryPanel';
import { ComplaintsOversightPanel } from './ComplaintsOversightPanel';
import { SarpanchApprovalsPanel } from './SarpanchApprovalsPanel';

export const ManagementDashboard = () => {
  const {
    currentUser,
    selectedVillage,
    showToast,
    triggerSmsAlert,
    orderRefreshKey,
    refreshOrders,
    setIsAuthModalOpen,
  } = useApp();

  const [activeTab, setActiveTab] = useState('overview');
  const [products, setProducts] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const isVendor = currentUser?.role === 'vendor';
  const isAdmin = currentUser?.role === 'admin';
  const hasAccess = isVendor || isAdmin;

  const loadData = useCallback(async () => {
    if (!hasAccess) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const storeFilter = isVendor ? currentUser?.storeName || '' : '';

    const [prodRes, cmpRes, ordRes] = await Promise.all([
      fetchProducts('all', '', storeFilter),
      isAdmin ? fetchComplaints('All', 'All', selectedVillage) : Promise.resolve({ success: true, complaints: [] }),
      isVendor && storeFilter ? fetchVendorOrdersApi(storeFilter) : fetchAllOrdersApi(),
    ]);

    setLoading(false);

    if (!prodRes.success || !cmpRes.success || !ordRes.success) {
      setErrorMsg(
        prodRes.message || cmpRes.message || ordRes.message || 'Some portal data failed to load.'
      );
    }

    setProducts(prodRes.products || []);
    setComplaints(cmpRes.complaints || []);
    setOrders(ordRes.orders || []);
  }, [hasAccess, isVendor, isAdmin, currentUser?.storeName, selectedVillage]);

  useEffect(() => {
    loadData();
  }, [loadData, orderRefreshKey]);

  const handleToggleStock = async (prodId) => {
    const res = await toggleProductStockApi(prodId);
    if (res.success) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === prodId ? res.product || { ...p, inStock: p.inStock === false } : p
        )
      );
      showToast('Inventory stock status updated.');
    } else {
      showToast(res.message || 'Failed to update stock status.', 'error');
    }
  };

  const handleUpdateComplaintStatus = async (cmpId, newStatus) => {
    const res = await updateComplaintStatusApi(cmpId, newStatus);
    if (res.success) {
      setComplaints((prev) =>
        prev.map((c) => (c.id === cmpId ? res.complaint || { ...c, status: newStatus } : c))
      );
      showToast(`Grievance marked as ${newStatus}.`);

      const cmp = complaints.find((c) => c.id === cmpId);
      if (cmp) {
        triggerSmsAlert({
          phone: cmp.citizenPhone || '',
          title: 'Civic Grievance Status Update',
          message: `Grievance "${cmp.title}" is now "${newStatus}".`,
        });
      }
    } else {
      showToast(res.message || 'Failed to update complaint status.', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId);
    const res = await updateOrderStatusApi(orderId, newStatus, `Updated to ${newStatus}`);
    setUpdatingOrderId(null);

    if (res.success && res.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      refreshOrders();
      showToast(`Order updated to "${newStatus}".`);

      if (res.order.smsNotification?.lastMessage) {
        triggerSmsAlert({
          phone: res.order.customer?.phone || '',
          title: `Order Status: ${newStatus}`,
          message: res.order.smsNotification.lastMessage,
        });
      }
    } else {
      showToast(res.message || 'Failed to update order status.', 'error');
    }
  };

  const handleAddProduct = async (payload) => {
    const res = await createProductApi(payload);
    if (res.success) {
      showToast(`Item "${payload.name}" added to catalogue.`);
      loadData();
      return true;
    }
    showToast(res.message || 'Failed to add product.', 'error');
    return false;
  };

  const handleBulkImportCsv = async (csvText) => {
    const lines = csvText.trim().split('\n');
    const importedItems = [];
    const storeName = currentUser?.storeName || '';

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      if (!line || (i === 0 && line.toLowerCase().includes('name,price'))) continue;

      const [name, price, category, unit, description] = line.split(',').map((s) => s?.trim());
      if (name && price && !Number.isNaN(Number(price))) {
        importedItems.push({
          name,
          price: Number(price),
          category: category || 'food',
          unit: unit || '1 item',
          description: description || '',
          storeName,
          inStock: true,
        });
      }
    }

    if (importedItems.length === 0) {
      showToast('No valid CSV rows found. Use: Name, Price, Category, Unit, Description', 'error');
      return false;
    }

    const res = await bulkImportProductsApi(importedItems);
    if (res.success) {
      showToast(`Imported ${importedItems.length} products successfully.`);
      loadData();
      return true;
    }
    showToast(res.message || 'Failed to import CSV data.', 'error');
    return false;
  };

  if (!hasAccess) {
    return (
      <div className="py-12">
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 max-w-md mx-auto shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
            <ShieldAlert size={24} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-1.5">
            Vendor or Admin Access Required
          </h3>
          <p className="text-sm text-slate-500 mb-5">
            Sign in with a Shop Owner or Panchayat Admin account to manage store inventory,
            orders, and civic grievances.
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

  const activeOrders = orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
  );
  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const pendingComplaintsCount = complaints.filter((c) => c.status !== 'Resolved').length;
  const resolvedRate =
    complaints.length > 0
      ? Math.round(
          (complaints.filter((c) => c.status === 'Resolved').length / complaints.length) * 100
        )
      : 0;

  return (
    <div className="dashboard-container">
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="px-2 pb-4 border-b border-slate-100 mb-2">
          <div className="text-[11px] font-extrabold text-slate-400 uppercase">Active Portal</div>
          <div className="font-extrabold text-base text-slate-900">
            {currentUser?.isSarpanch
              ? 'Sarpanch (Panchayat Head)'
              : isAdmin
              ? 'Panchayat Official'
              : 'Vendor Operations'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {currentUser?.storeName || currentUser?.village || selectedVillage || 'All Areas'}
          </div>
        </div>

        <button
          type="button"
          className={`sidebar-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <TrendingUp size={18} />
          <span>Overview</span>
        </button>

        <button
          type="button"
          className={`sidebar-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          <Truck size={18} />
          <span>Orders Pipeline</span>
          {activeOrders.length > 0 && (
            <span className="ml-auto bg-primary text-white text-[11px] font-extrabold px-2 py-0.5 rounded-full">
              {activeOrders.length}
            </span>
          )}
        </button>

        <button
          type="button"
          className={`sidebar-tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          <Package size={18} />
          <span>Catalogue ({products.length})</span>
        </button>

        {isAdmin && (
          <button
            type="button"
            className={`sidebar-tab-btn ${activeTab === 'complaints' ? 'active' : ''}`}
            onClick={() => setActiveTab('complaints')}
          >
            <AlertTriangle size={18} />
            <span>Civic Oversight</span>
          </button>
        )}

        {currentUser?.isSarpanch && (
          <button
            type="button"
            className={`sidebar-tab-btn ${activeTab === 'sarpanch' ? 'active' : ''}`}
            onClick={() => setActiveTab('sarpanch')}
          >
            <ShieldAlert size={18} />
            <span>Staff Approvals</span>
          </button>
        )}
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        <div className="dashboard-header-card">
          <div>
            <div className="text-xs text-amber-200 font-bold uppercase mb-1">
              {isAdmin ? 'Panchayat Administration' : 'Storefront Operations'}
            </div>
            <h2 className="text-2xl font-bold text-white">Welcome back, {currentUser?.name}</h2>
            <p className="text-slate-400 text-xs mt-1">
              Managing live orders{isAdmin ? ', catalogues, and civic tickets' : ' and store catalogue'}.
            </p>
          </div>

          <button
            type="button"
            className="btn-secondary bg-white/15 text-white border-white/25"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>Refresh Data</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-800">
            <span>{errorMsg}</span>
            <button type="button" onClick={loadData} className="btn-secondary text-xs py-1 px-3">
              Retry
            </button>
          </div>
        )}

        {/* Stats Grid */}
        <div className="stats-grid-4">
          <div className="stat-card-bento">
            <div className="stat-header">
              <span className="stat-lbl">Order Revenue</span>
              <div className="stat-icon-wrap bg-orange-50 text-orange-600">
                <ShoppingBag size={20} />
              </div>
            </div>
            <div className="stat-val">₹{totalRevenue.toLocaleString()}</div>
            <div className="stat-trend positive">{orders.length} Total Orders</div>
          </div>

          <div className="stat-card-bento">
            <div className="stat-header">
              <span className="stat-lbl">Active Orders</span>
              <div className="stat-icon-wrap bg-emerald-50 text-emerald-600">
                <Truck size={20} />
              </div>
            </div>
            <div className="stat-val">{activeOrders.length}</div>
            <div className="text-xs text-slate-500 font-semibold">
              {orders.filter((o) => o.status === 'Out for Delivery').length} Out for delivery
            </div>
          </div>

          <div className="stat-card-bento">
            <div className="stat-header">
              <span className="stat-lbl">Catalogue Items</span>
              <div className="stat-icon-wrap bg-blue-50 text-blue-600">
                <Package size={20} />
              </div>
            </div>
            <div className="stat-val">{products.length}</div>
            <div className="text-xs text-slate-500 font-semibold">
              {products.filter((p) => p.inStock !== false).length} In stock
            </div>
          </div>

          {isAdmin && (
            <div className="stat-card-bento">
              <div className="stat-header">
                <span className="stat-lbl">Grievance Resolution</span>
                <div className="stat-icon-wrap bg-amber-50 text-amber-600">
                  <CheckCircle2 size={20} />
                </div>
              </div>
              <div className="stat-val">{resolvedRate}%</div>
              <div className="text-xs text-slate-500 font-semibold">
                {pendingComplaintsCount} Pending resolution
              </div>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {(activeTab === 'overview' || activeTab === 'orders') && (
              <VendorOrdersPanel
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                updatingOrderId={updatingOrderId}
              />
            )}

            {(activeTab === 'overview' || activeTab === 'inventory') && (
              <InventoryPanel
                products={products}
                defaultStoreName={currentUser?.storeName || ''}
                onToggleStock={handleToggleStock}
                onAddProduct={handleAddProduct}
                onBulkImportCsv={handleBulkImportCsv}
              />
            )}

            {isAdmin && (activeTab === 'overview' || activeTab === 'complaints') && (
              <ComplaintsOversightPanel
                complaints={complaints}
                onUpdateStatus={handleUpdateComplaintStatus}
              />
            )}

            {currentUser?.isSarpanch && (activeTab === 'overview' || activeTab === 'sarpanch') && (
              <SarpanchApprovalsPanel />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};
