import React, { useState, useEffect, useCallback } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { HeroSection } from './components/marketplace/HeroSection';
import { StoreCard } from './components/marketplace/StoreCard';
import { ProductCard } from './components/marketplace/ProductCard';
import { CartDrawer } from './components/marketplace/CartDrawer';
import { ComplaintSection } from './components/complaints/ComplaintSection';
import { EventsSection } from './components/events/EventsSection';
import { ManagementDashboard } from './components/dashboard/ManagementDashboard';
import { OrdersView } from './components/orders/OrdersView';
import { SmsNotificationToast } from './components/common/SmsNotificationToast';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { EmergencyModal } from './components/emergency/EmergencyModal';
import { AuthModal } from './components/auth/AuthModal';
import { ProfileModal } from './components/auth/ProfileModal';
import { Footer } from './components/layout/Footer';
import { fetchStores, fetchProducts } from './services/api';
import {
  Utensils,
  ShoppingBasket,
  Pill,
  Filter,
  AlertCircle,
  CheckCircle2,
  Info,
  Store,
  Package,
  X,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import './styles/global.css';

const MainContent = () => {
  const {
    activeTab,
    selectedCategory,
    setSelectedCategory,
    selectedStore,
    setSelectedStore,
    selectedVillage,
    setAvailableVillages,
    searchQuery,
    setSearchQuery,
    toast,
  } = useApp();

  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadMarketplaceData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');

    const [sRes, pRes] = await Promise.all([
      fetchStores(selectedCategory, selectedVillage),
      fetchProducts(selectedCategory, searchQuery, selectedStore?.name || ''),
    ]);

    setLoading(false);

    if (!sRes.success || !pRes.success) {
      setErrorMsg(sRes.message || pRes.message || 'Unable to connect to marketplace services.');
    }

    const nextStores = sRes.stores || [];
    setStores(nextStores);
    setProducts(pRes.products || []);

    // Dynamically register discovered villages from stores
    const discovered = Array.from(
      new Set(nextStores.map((s) => s.village).filter(Boolean))
    );
    if (discovered.length > 0) {
      setAvailableVillages((prev) => Array.from(new Set([...prev, ...discovered])));
    }
  }, [selectedCategory, selectedVillage, searchQuery, selectedStore?.name, setAvailableVillages]);

  useEffect(() => {
    if (activeTab === 'marketplace') {
      loadMarketplaceData();
    }
  }, [activeTab, loadMarketplaceData]);

  const handleStoreClick = (store) => {
    if (selectedStore?.id === store.id) {
      setSelectedStore(null);
    } else {
      setSelectedStore(store);
    }
  };

  const resetMarketplaceFilters = () => {
    setSelectedCategory('all');
    setSelectedStore(null);
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Floating Toast Alert */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-6 right-6 z-[300] text-white px-5 py-3.5 rounded-2xl shadow-lg flex items-center gap-2.5 text-sm font-semibold"
            style={{
              background:
                toast.type === 'error'
                  ? 'var(--emergency)'
                  : toast.type === 'info'
                  ? 'var(--slate-900)'
                  : 'var(--emerald-600)',
            }}
          >
            {toast.type === 'error' ? (
              <AlertCircle size={18} />
            ) : toast.type === 'info' ? (
              <Info size={18} />
            ) : (
              <CheckCircle2 size={18} />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="container flex-1">
        <AnimatePresence mode="wait">
          {activeTab === 'marketplace' && (
            <motion.div
              key="marketplace"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <HeroSection />

              {/* Category Filter Tabs */}
              <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
                <div className="filter-tabs-row m-0">
                  <button
                    type="button"
                    className={`filter-pill ${selectedCategory === 'all' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedStore(null);
                    }}
                  >
                    <Filter size={14} /> All Categories
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${selectedCategory === 'food' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory('food');
                      setSelectedStore(null);
                    }}
                  >
                    <Utensils size={14} /> Food &amp; Mess Meals
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${selectedCategory === 'grocery' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory('grocery');
                      setSelectedStore(null);
                    }}
                  >
                    <ShoppingBasket size={14} /> Kirana &amp; Groceries
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${selectedCategory === 'pharmacy' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory('pharmacy');
                      setSelectedStore(null);
                    }}
                  >
                    <Pill size={14} /> Pharmacy
                  </button>
                </div>

                <div className="text-xs text-slate-500 font-semibold">
                  {selectedVillage ? (
                    <>
                      Showing vendors in <strong>{selectedVillage}</strong>
                    </>
                  ) : (
                    'Showing all service areas'
                  )}
                </div>
              </div>

              {errorMsg && (
                <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-800">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={loadMarketplaceData}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    <RefreshCw size={13} /> Retry
                  </button>
                </div>
              )}

              {/* Verified Local Stores */}
              <div className="mb-10">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold">Verified Local Stores</h3>
                  <span className="text-xs text-slate-500 font-semibold">
                    {stores.length} store(s)
                  </span>
                </div>

                {loading ? (
                  <div className="stores-grid">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-64 rounded-2xl bg-slate-200/60 animate-pulse border border-slate-200"
                      />
                    ))}
                  </div>
                ) : stores.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                    <Store size={36} className="text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No stores found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Try clearing your category or village filter.
                    </p>
                  </div>
                ) : (
                  <div className="stores-grid">
                    {stores.map((s) => (
                      <StoreCard
                        key={s.id}
                        store={s}
                        isSelected={selectedStore?.id === s.id}
                        onSelect={() => handleStoreClick(s)}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Products Catalogue */}
              <div className="mb-12">
                <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                  <div>
                    <h3 className="text-xl font-bold">
                      {selectedStore ? `${selectedStore.name} Menu` : 'Product Catalogue'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Fresh items from verified sellers with Cash-on-Delivery
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {selectedStore && (
                      <button
                        type="button"
                        onClick={() => setSelectedStore(null)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary text-xs font-bold border border-primary-200 hover:bg-primary-100"
                      >
                        <span>Store: {selectedStore.name}</span>
                        <X size={13} />
                      </button>
                    )}
                    <span className="text-xs text-slate-500 font-semibold">
                      {products.length} item(s)
                    </span>
                  </div>
                </div>

                {loading ? (
                  <div className="products-grid">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="h-56 rounded-2xl bg-slate-200/60 animate-pulse border border-slate-200"
                      />
                    ))}
                  </div>
                ) : products.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                    <Package size={38} className="text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-700">No matching products</p>
                    <p className="text-xs text-slate-400 mt-1 mb-4">
                      Try a different search query, store, or category.
                    </p>
                    {(selectedCategory !== 'all' || selectedStore || searchQuery) && (
                      <button
                        type="button"
                        onClick={resetMarketplaceFilters}
                        className="btn-secondary text-xs mx-auto"
                      >
                        Reset All Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="products-grid">
                    {products.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'complaints' && (
            <motion.div
              key="complaints"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <ComplaintSection />
            </motion.div>
          )}

          {activeTab === 'orders' && (
            <motion.div
              key="orders"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <OrdersView />
            </motion.div>
          )}

          {activeTab === 'events' && (
            <motion.div
              key="events"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <EventsSection />
            </motion.div>
          )}

          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <ManagementDashboard />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <CartDrawer />
      <EmergencyModal />
      <AuthModal />
      <ProfileModal />
      <SmsNotificationToast />

      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <ErrorBoundary>
        <MainContent />
      </ErrorBoundary>
    </AppProvider>
  );
}
