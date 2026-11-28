import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { updateProfileApi, changePasswordApi } from '../../services/api';
import { X, User, KeyRound, Shield, CheckCircle2, AlertCircle, Save, Store, MapPin, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const ProfileModal = () => {
  const { isProfileModalOpen, setIsProfileModalOpen, currentUser, setCurrentUser, showToast } =
    useApp();

  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'password'

  // Edit details form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setVillage(currentUser.village || '');
    }
  }, [currentUser, isProfileModalOpen]);

  if (!currentUser) return null;

  const handleUpdateDetails = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Name cannot be empty.', 'error');
      return;
    }

    setSavingDetails(true);
    const res = await updateProfileApi({
      name: name.trim(),
      phone: phone.trim(),
      village: village.trim(),
    });
    setSavingDetails(false);

    if (res.success && res.user) {
      setCurrentUser(res.user);
      try {
        localStorage.setItem('communitycart_user', JSON.stringify(res.user));
        if (res.token) {
          localStorage.setItem('communitycart_token', res.token);
        }
      } catch {
        // Ignore storage errors
      }
      showToast('Profile details updated successfully!');
    } else {
      showToast(res.message || 'Failed to update profile.', 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Please enter your current password.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters long.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    setSavingPassword(true);
    const res = await changePasswordApi({
      currentPassword,
      newPassword,
    });
    setSavingPassword(false);

    if (res.success) {
      showToast('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setActiveTab('details');
    } else {
      showToast(res.message || 'Failed to change password.', 'error');
    }
  };

  return (
    <AnimatePresence>
      {isProfileModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="modal-overlay"
          onClick={() => setIsProfileModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            className="modal-card max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-primary-100 text-primary flex items-center justify-center font-extrabold text-lg">
                  {currentUser.name?.charAt(0) || 'U'}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900 leading-tight">My Profile</h3>
                  <div className="text-xs text-slate-500">
                    {currentUser.email}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="modal-close-btn static"
                onClick={() => setIsProfileModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Badges Bar */}
            <div className="flex items-center gap-2 flex-wrap mb-4 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
              <span className="font-bold text-slate-700 capitalize flex items-center gap-1">
                <Shield size={13} className="text-primary" /> Role: {currentUser.role}
              </span>

              {currentUser.isSarpanch && (
                <span className="bg-amber-100 text-amber-900 font-extrabold px-2 py-0.5 rounded text-[11px] border border-amber-300">
                  Sarpanch (Gram Panchayat Head)
                </span>
              )}

              {currentUser.storeName && (
                <span className="bg-sky-50 text-sky-800 font-semibold px-2 py-0.5 rounded text-[11px] border border-sky-200 flex items-center gap-1">
                  <Store size={12} /> {currentUser.storeName}
                </span>
              )}

              {currentUser.village && (
                <span className="text-slate-500 flex items-center gap-1">
                  <MapPin size={12} /> {currentUser.village}
                </span>
              )}
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-4 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'details'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'bg-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <User size={14} />
                <span>Personal Info</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('password')}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'password'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'bg-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound size={14} />
                <span>Change Password</span>
              </button>
            </div>

            {/* Details Form */}
            {activeTab === 'details' && (
              <form onSubmit={handleUpdateDetails} className="flex flex-col gap-3.5 text-sm">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Village / Panchayat Service Area
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rampur Panchayat"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 mt-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsProfileModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={savingDetails} className="btn-primary">
                    <Save size={15} />
                    <span>{savingDetails ? 'Saving...' : 'Save Profile'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Password Form */}
            {activeTab === 'password' && (
              <form onSubmit={handleChangePassword} className="flex flex-col gap-3.5 text-sm">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Current Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    New Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Confirm New Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 mt-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsProfileModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={savingPassword} className="btn-primary">
                    <KeyRound size={15} />
                    <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
