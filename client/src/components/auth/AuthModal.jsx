import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { loginApi, registerApi } from '../../services/api';
import { X, User, Store, Shield, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const AuthModal = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    loginUser,
    currentUser,
    logoutUser,
    selectedVillage,
    showToast,
  } = useApp();

  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('citizen');

  const [name, setName] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeCategory, setStoreCategory] = useState('food');
  const [village, setVillage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!emailOrPhone.trim() || !password) {
      showToast('Please enter your credentials and password.', 'error');
      return;
    }

    setSubmitting(true);

    if (mode === 'login') {
      const res = await loginApi({
        email: emailOrPhone.trim(),
        password,
        role,
      });
      setSubmitting(false);

      if (res.success && res.user) {
        loginUser(res.user, res.token || '');
        setPassword('');
      } else if (res.approvalPending) {
        showToast('Your Panchayat account is pending approval by the Sarpanch.', 'info');
      } else {
        showToast(res.message || 'Sign in failed. Please check your credentials.', 'error');
      }
    } else {
      if (!name.trim()) {
        setSubmitting(false);
        showToast('Please enter your full name.', 'error');
        return;
      }
      if (role === 'vendor' && !storeName.trim()) {
        setSubmitting(false);
        showToast('Please enter your store or enterprise name.', 'error');
        return;
      }

      const isEmail = emailOrPhone.includes('@');
      const res = await registerApi({
        name: name.trim(),
        email: emailOrPhone.trim(),
        phone: isEmail ? '' : emailOrPhone.trim(),
        password,
        role,
        village: village.trim() || selectedVillage || '',
        storeName: role === 'vendor' ? storeName.trim() : undefined,
        storeCategory: role === 'vendor' ? storeCategory : undefined,
      });
      setSubmitting(false);

      if (res.success && res.user) {
        if (res.pendingApproval) {
          showToast(res.message || 'Account created! Waiting for Sarpanch approval.', 'info');
          setIsAuthModalOpen(false);
        } else {
          loginUser(res.user, res.token || '');
          setPassword('');
        }
      } else {
        showToast(res.message || 'Registration failed.', 'error');
      }
    }
  };

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="modal-overlay"
          onClick={() => setIsAuthModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.2 }}
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              aria-label="Close authentication modal"
              onClick={() => setIsAuthModalOpen(false)}
            >
              <X size={16} />
            </button>

            {currentUser ? (
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-12 h-12 rounded-full bg-primary-100 text-primary flex items-center justify-center font-extrabold text-xl">
                    {currentUser.name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{currentUser.name}</h3>
                    <div className="text-xs text-slate-500">
                      {currentUser.email}
                      {currentUser.village ? ` • ${currentUser.village}` : ''}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-6 flex flex-col gap-1.5 text-sm">
                  <div>
                    <strong>Account Role:</strong>{' '}
                    <span className="capitalize">{currentUser.role}</span>
                  </div>
                  {currentUser.storeName && (
                    <div>
                      <strong>Registered Shop:</strong> {currentUser.storeName}
                    </div>
                  )}
                  {currentUser.village && (
                    <div>
                      <strong>Service Area:</strong> {currentUser.village}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsAuthModalOpen(false)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className="btn-primary bg-red-600 hover:bg-red-700"
                    onClick={() => {
                      logoutUser();
                      setIsAuthModalOpen(false);
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-5">
                  <h3 className="text-xl font-bold mb-1">
                    {mode === 'login' ? 'Sign In to CommunityCart' : 'Create Account'}
                  </h3>
                  <p className="text-slate-500 text-xs">
                    Access local stores, track deliveries, and manage civic complaints.
                  </p>
                </div>

                {/* Role Tabs */}
                <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl mb-3 gap-1">
                  {[
                    { id: 'citizen', label: 'Citizen', icon: <User size={14} /> },
                    { id: 'vendor', label: 'Shop Owner', icon: <Store size={14} /> },
                    { id: 'admin', label: 'Panchayat', icon: <Shield size={14} /> },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRole(item.id)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        role === item.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'bg-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>

                {role === 'admin' && mode === 'register' && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 mb-4 flex items-start gap-2">
                    <Shield size={16} className="text-amber-700 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>Panchayat Governance:</strong> The 1st registered Panchayat account is designated as the <strong>Sarpanch</strong>. Subsequent Panchayat staff accounts will remain pending until approved by the Sarpanch.
                    </span>
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="flex flex-col gap-3.5">
                  {mode === 'register' && (
                    <div>
                      <label className="block text-xs font-bold mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Email or Mobile Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="you@example.com or mobile number"
                      value={emailOrPhone}
                      onChange={(e) => setEmailOrPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  {mode === 'register' && (
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        Village / Panchayat Area
                      </label>
                      <input
                        type="text"
                        placeholder="Enter your village or ward name"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  )}

                  {mode === 'register' && role === 'vendor' && (
                    <>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Shop / Enterprise Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Your shop name"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Business Category
                        </label>
                        <select
                          value={storeCategory}
                          onChange={(e) => setStoreCategory(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                          <option value="food">Food &amp; Mess Catering</option>
                          <option value="grocery">Grocery &amp; Farm Produce</option>
                          <option value="pharmacy">Pharmacy / Medical Store</option>
                        </select>
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary w-full py-3 mt-1 justify-center"
                  >
                    <span>
                      {submitting
                        ? 'Please wait...'
                        : mode === 'login'
                        ? 'Sign In'
                        : 'Create Account'}
                    </span>
                    <ArrowRight size={17} />
                  </button>

                  <div className="text-center mt-1">
                    {mode === 'login' ? (
                      <span className="text-xs text-slate-500">
                        Don&apos;t have an account?{' '}
                        <button
                          type="button"
                          onClick={() => setMode('register')}
                          className="text-primary font-bold hover:underline"
                        >
                          Register Now
                        </button>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Already have an account?{' '}
                        <button
                          type="button"
                          onClick={() => setMode('login')}
                          className="text-primary font-bold hover:underline"
                        >
                          Sign In
                        </button>
                      </span>
                    )}
                  </div>
                </form>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
