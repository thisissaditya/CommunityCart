import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShoppingBag,
  PhoneCall,
  MapPin,
  User,
  ChevronDown,
  Store,
  FileText,
  Calendar,
  LayoutDashboard,
  Truck,
  Menu,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const Navbar = () => {
  const {
    currentUser,
    selectedVillage,
    setSelectedVillage,
    availableVillages,
    activeTab,
    setActiveTab,
    cartCount,
    setIsCartOpen,
    setIsEmergencyModalOpen,
    setIsAuthModalOpen,
    setIsProfileModalOpen,
  } = useApp();

  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const locationRef = useRef(null);

  const canAccessPortal =
    currentUser?.role === 'vendor' || currentUser?.role === 'admin';

  useEffect(() => {
    const handleOutside = (e) => {
      if (locationRef.current && !locationRef.current.contains(e.target)) {
        setIsLocationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems = [
    { id: 'marketplace', label: 'Marketplace', icon: <Store size={17} /> },
    { id: 'orders', label: 'My Orders', icon: <Truck size={17} /> },
    { id: 'complaints', label: 'Civic Complaints', icon: <FileText size={17} /> },
    { id: 'events', label: 'Health & Events', icon: <Calendar size={17} /> },
    ...(canAccessPortal
      ? [{ id: 'dashboard', label: 'Management Portal', icon: <LayoutDashboard size={17} /> }]
      : []),
  ];

  const handleNavigate = (tabId) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* 24x7 Emergency Help Strip */}
      <div className="emergency-strip">
        <div className="container">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="emergency-strip-content">
              <span className="emergency-pulse-dot" />
              <span>
                24/7 Emergency Hotline: Call <strong>108</strong> (Ambulance),{' '}
                <strong>112</strong> (Police)
              </span>
            </div>
            <button
              type="button"
              className="btn-sos-header"
              onClick={() => setIsEmergencyModalOpen(true)}
              title="Open Emergency Contacts & SOS Dispatch"
            >
              <PhoneCall size={13} />
              <span>EMERGENCY SOS</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Sticky Navigation Bar */}
      <header className="navbar-header">
        <div className="container">
          <div className="navbar-inner">
            {/* Brand */}
            <button
              type="button"
              className="brand-wrapper bg-transparent border-none text-left flex-shrink-0"
              onClick={() => handleNavigate('marketplace')}
            >
              <img src="/logo.svg" alt="CommunityCart" className="brand-logo" />
              <div className="flex flex-col justify-center">
                <span className="brand-text-title">CommunityCart</span>
                <span className="brand-text-sub hidden sm:block">
                  Unified Rural Platform
                </span>
              </div>
            </button>

            {/* Village Selector */}
            <div ref={locationRef} className="relative hidden lg:block">
              <button
                type="button"
                className="location-selector"
                onClick={() => setIsLocationDropdownOpen((prev) => !prev)}
              >
                <MapPin size={18} className="text-primary flex-shrink-0" />
                <div className="location-text">
                  <span className="location-label">Service Area</span>
                  <span className="location-val truncate max-w-[130px]">{selectedVillage || 'All Areas'}</span>
                </div>
                <ChevronDown size={14} className="text-slate-400 flex-shrink-0" />
              </button>

              <AnimatePresence>
                {isLocationDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute top-full left-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 w-64 z-[250] py-2 max-h-72 overflow-y-auto"
                  >
                    <div className="px-4 py-1.5 text-[11px] font-bold text-slate-400 uppercase">
                      Select Service Area
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVillage('');
                        setIsLocationDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                        !selectedVillage
                          ? 'bg-primary-50 text-primary font-bold'
                          : 'text-slate-700 hover:bg-slate-50 font-medium'
                      }`}
                    >
                      <MapPin size={14} />
                      <span>All Areas</span>
                    </button>
                    {availableVillages.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          setSelectedVillage(v);
                          setIsLocationDropdownOpen(false);
                        }}
                        className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                          selectedVillage === v
                            ? 'bg-primary-50 text-primary font-bold'
                            : 'text-slate-700 hover:bg-slate-50 font-medium'
                        }`}
                      >
                        <MapPin size={14} />
                        <span className="truncate">{v}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Desktop Navigation */}
            <nav className="nav-links-row" aria-label="Main navigation">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-link-btn ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => handleNavigate(item.id)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="nav-actions">
              <button
                type="button"
                className="btn-cart-nav"
                onClick={() => setIsCartOpen(true)}
              >
                <ShoppingBag size={18} />
                <span className="hidden sm:inline">Cart</span>
                {cartCount > 0 && <span className="cart-count-badge">{cartCount}</span>}
              </button>

              {currentUser ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="btn-secondary py-1.5 px-3 text-xs sm:text-sm font-bold flex items-center gap-1.5"
                    onClick={() => setIsProfileModalOpen(true)}
                    title="Edit profile & change password"
                  >
                    <User size={15} />
                    <span>{currentUser.name?.split(' ')[0]}</span>
                    {currentUser.isSarpanch && (
                      <span className="hidden sm:inline bg-amber-200 text-amber-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded">
                        Sarpanch
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="text-xs text-slate-400 hover:text-slate-700 underline p-1 hidden sm:inline"
                    onClick={() => setIsAuthModalOpen(true)}
                  >
                    Account
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-primary py-2 px-4 text-xs sm:text-sm"
                  onClick={() => setIsAuthModalOpen(true)}
                >
                  Sign In
                </button>
              )}

              <button
                type="button"
                className="sm:hidden p-2 rounded-lg border border-slate-200 text-slate-700 bg-white"
                aria-label="Toggle navigation menu"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              >
                {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="sm:hidden overflow-hidden border-t border-slate-200 bg-white"
            >
              <div className="container py-3 flex flex-col gap-1.5">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                      activeTab === item.id
                        ? 'bg-primary-50 text-primary'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}

                {availableVillages.length > 0 && (
                  <div className="pt-2 mt-1 border-t border-slate-100">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                      Service Area
                    </label>
                    <select
                      value={selectedVillage}
                      onChange={(e) => setSelectedVillage(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-slate-50"
                    >
                      <option value="">All Areas</option>
                      {availableVillages.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
};
