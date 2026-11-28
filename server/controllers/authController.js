import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Store from '../models/Store.js';
import { getDBStatus } from '../config/db.js';
import { getJwtSecret } from '../config/env.js';
import { memoryStore } from '../config/memoryStore.js';
import { buildCaseInsensitiveRegex, normalizePhone, sanitizeUser, isValidObjectId } from '../utils/helpers.js';

const VALID_ROLES = ['citizen', 'vendor', 'admin'];

const mapStoreCategory = (cat) => {
  if (cat === 'restaurant') return 'food';
  if (cat === 'agro') return 'grocery';
  if (['food', 'grocery', 'pharmacy', 'services'].includes(cat)) return cat;
  return 'food';
};

const signAuthToken = (user) => {
  const safe = sanitizeUser(user);
  return jwt.sign(
    {
      id: safe.id,
      email: safe.email,
      role: safe.role,
      name: safe.name,
      isSarpanch: Boolean(safe.isSarpanch),
      approvalStatus: safe.approvalStatus || 'approved',
      storeName: safe.storeName || null,
      village: safe.village || 'Rampur Panchayat',
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
};

const ensureVendorStoreExists = async ({ storeName, storeCategory, ownerName, phone, village }) => {
  if (!storeName) return;
  const normalizedCategory = mapStoreCategory(storeCategory);

  if (getDBStatus()) {
    const existingStore = await Store.findOne({ name: buildCaseInsensitiveRegex(storeName, true) });
    if (!existingStore) {
      await Store.create({
        name: storeName.trim(),
        category: normalizedCategory,
        description: `Verified local ${normalizedCategory} enterprise in ${village || 'Rampur Panchayat'}.`,
        ownerName: ownerName.trim(),
        phone: phone || '',
        village: village || 'Rampur Panchayat',
        address: village || 'Village Main Market',
        isOpen: true,
      });
    }
    return;
  }

  const exists = memoryStore.stores.some(
    (s) => s.name.toLowerCase() === storeName.trim().toLowerCase()
  );
  if (!exists) {
    memoryStore.stores.unshift({
      id: `store-${Date.now()}`,
      name: storeName.trim(),
      category: normalizedCategory,
      description: `Verified local ${normalizedCategory} enterprise in ${village || 'Rampur Panchayat'}.`,
      ownerName: ownerName.trim(),
      phone: phone || '',
      village: village || 'Rampur Panchayat',
      address: village || 'Village Main Market',
      rating: 4.5,
      deliveryTime: '20-30 mins',
      deliveryFee: 0,
      minOrder: 40,
      openHours: '08:00 AM - 09:00 PM',
      isOpen: true,
      featuredBadge: 'New Local Partner',
      image: '',
    });
  }
};

export const register = async (req, res) => {
  try {
    const {
      name,
      email: rawIdentifier,
      phone: rawPhone,
      password,
      role = 'citizen',
      village = 'Rampur Panchayat',
      storeName,
      storeCategory,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Please provide your full name.' });
    }

    const identifier = String(rawIdentifier || rawPhone || '').trim();
    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email address or mobile number.',
      });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}.`,
      });
    }

    if (role === 'vendor' && (!storeName || !String(storeName).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Shop / Enterprise name is required for vendor accounts.',
      });
    }

    const isEmailIdentifier = identifier.includes('@');
    const cleanPhone = normalizePhone(rawPhone || (isEmailIdentifier ? '' : identifier));

    if (!isEmailIdentifier && cleanPhone.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address or 10-digit mobile number.',
      });
    }

    const normalizedEmail = isEmailIdentifier
      ? identifier.toLowerCase()
      : `${cleanPhone}@phone.communitycart.local`;
    const resolvedVillage = String(village || '').trim() || 'Rampur Panchayat';
    const resolvedStoreName = role === 'vendor' ? String(storeName).trim() : null;
    const resolvedStoreCategory = role === 'vendor' ? mapStoreCategory(storeCategory) : null;
    const hashedPassword = await bcrypt.hash(String(password), 10);

    // Panchayat role restrictions:
    // If role is admin:
    // 1st Panchayat role created automatically becomes the Sarpanch (approved immediately).
    // Subsequent Panchayat registrations are created as approvalStatus: 'pending' and need Sarpanch approval!
    let isSarpanch = false;
    let approvalStatus = 'approved';

    if (role === 'admin') {
      if (getDBStatus()) {
        const existingAdminCount = await User.countDocuments({ role: 'admin' });
        if (existingAdminCount === 0) {
          isSarpanch = true;
          approvalStatus = 'approved';
        } else {
          isSarpanch = false;
          approvalStatus = 'pending';
        }
      } else {
        const existingAdminCount = memoryStore.users.filter((u) => u.role === 'admin').length;
        if (existingAdminCount === 0) {
          isSarpanch = true;
          approvalStatus = 'approved';
        } else {
          isSarpanch = false;
          approvalStatus = 'pending';
        }
      }
    }

    if (getDBStatus()) {
      const duplicateConditions = [{ email: normalizedEmail }];
      if (cleanPhone) duplicateConditions.push({ phone: cleanPhone });

      const existingUser = await User.findOne({ $or: duplicateConditions });
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email or mobile number already exists.',
        });
      }

      const user = await User.create({
        name: String(name).trim(),
        email: normalizedEmail,
        phone: cleanPhone,
        password: hashedPassword,
        role,
        isSarpanch,
        approvalStatus,
        village: resolvedVillage,
        storeName: resolvedStoreName,
        storeCategory: resolvedStoreCategory,
      });

      if (role === 'vendor') {
        await ensureVendorStoreExists({
          storeName: resolvedStoreName,
          storeCategory: resolvedStoreCategory,
          ownerName: String(name),
          phone: cleanPhone,
          village: resolvedVillage,
        });
      }

      const safeUser = sanitizeUser(user);

      if (role === 'admin' && approvalStatus === 'pending') {
        return res.status(201).json({
          success: true,
          pendingApproval: true,
          message: 'Panchayat account registration submitted. Please wait for the Sarpanch to approve your account.',
          user: safeUser,
        });
      }

      const token = signAuthToken(safeUser);
      return res.status(201).json({ success: true, token, user: safeUser });
    }

    // In-memory fallback
    const duplicate = memoryStore.users.find(
      (u) =>
        u.email.toLowerCase() === normalizedEmail ||
        (cleanPhone && normalizePhone(u.phone) === cleanPhone)
    );
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or mobile number already exists.',
      });
    }

    const newUser = {
      id: `user-${Date.now()}`,
      name: String(name).trim(),
      email: normalizedEmail,
      phone: cleanPhone,
      password: hashedPassword,
      role,
      isSarpanch,
      approvalStatus,
      village: resolvedVillage,
      storeName: resolvedStoreName,
      storeCategory: resolvedStoreCategory,
    };
    memoryStore.users.push(newUser);

    if (role === 'vendor') {
      await ensureVendorStoreExists({
        storeName: resolvedStoreName,
        storeCategory: resolvedStoreCategory,
        ownerName: String(name),
        phone: cleanPhone,
        village: resolvedVillage,
      });
    }

    const safeUser = sanitizeUser(newUser);

    if (role === 'admin' && approvalStatus === 'pending') {
      return res.status(201).json({
        success: true,
        pendingApproval: true,
        message: 'Panchayat account registration submitted. Please wait for the Sarpanch to approve your account.',
        user: safeUser,
      });
    }

    const token = signAuthToken(safeUser);
    return res.status(201).json({ success: true, token, user: safeUser });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email: rawIdentifier, phone: rawPhone, password } = req.body;
    const identifier = String(rawIdentifier || rawPhone || '').trim();

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email/mobile number and password.',
      });
    }

    const lowerIdentifier = identifier.toLowerCase();
    const normalizedPhone = normalizePhone(identifier);

    let user = null;

    if (getDBStatus()) {
      const lookupConditions = [{ email: lowerIdentifier }];
      if (normalizedPhone.length >= 10) {
        lookupConditions.push({ phone: normalizedPhone });
        lookupConditions.push({ phone: identifier });
      }
      user = await User.findOne({ $or: lookupConditions }).select('+password');
    } else {
      user = memoryStore.users.find(
        (u) =>
          u.email.toLowerCase() === lowerIdentifier ||
          (normalizedPhone.length >= 10 && normalizePhone(u.phone) === normalizedPhone)
      );
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check your email/mobile number and password.',
      });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check your email/mobile number and password.',
      });
    }

    // Check approval status for admin roles
    if (user.role === 'admin') {
      if (user.approvalStatus === 'pending') {
        return res.status(403).json({
          success: false,
          approvalPending: true,
          message: 'Your Panchayat account registration is pending approval by the Sarpanch.',
        });
      }
      if (user.approvalStatus === 'rejected') {
        return res.status(403).json({
          success: false,
          approvalRejected: true,
          message: 'Your Panchayat account application was declined by the Sarpanch.',
        });
      }
    }

    const safeUser = sanitizeUser(user);
    const token = signAuthToken(safeUser);
    return res.status(200).json({ success: true, token, user: safeUser });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getCurrentUser = async (req, res) => {
  return res.json({
    success: true,
    user: req.user,
  });
};

export const updateProfile = async (req, res) => {
  try {
    const { name, phone, village } = req.body;
    const userId = req.user.id;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Name cannot be empty.' });
    }

    const cleanPhone = phone ? normalizePhone(phone) : '';

    if (getDBStatus()) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

      user.name = String(name).trim();
      if (cleanPhone) user.phone = cleanPhone;
      if (village) user.village = String(village).trim();

      await user.save();
      const safe = sanitizeUser(user);
      const token = signAuthToken(safe);
      return res.json({ success: true, message: 'Profile updated successfully.', user: safe, token });
    }

    const user = memoryStore.users.find((u) => u.id === userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    user.name = String(name).trim();
    if (cleanPhone) user.phone = cleanPhone;
    if (village) user.village = String(village).trim();

    const safe = sanitizeUser(user);
    const token = signAuthToken(safe);
    return res.json({ success: true, message: 'Profile updated successfully.', user: safe, token });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both your current password and new password.',
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    let user = null;
    if (getDBStatus()) {
      user = await User.findById(userId).select('+password');
    } else {
      user = memoryStore.users.find((u) => u.id === userId);
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(String(currentPassword), user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect current password.',
      });
    }

    const hashedNew = await bcrypt.hash(String(newPassword), 10);
    user.password = hashedNew;

    if (getDBStatus()) {
      await user.save();
    }

    return res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Sarpanch: List Panchayat registration applications
export const getPanchayatRequests = async (req, res) => {
  try {
    if (!req.user.isSarpanch) {
      return res.status(403).json({
        success: false,
        message: 'Only the Sarpanch can view and manage Panchayat membership requests.',
      });
    }

    if (getDBStatus()) {
      const requests = await User.find({ role: 'admin' }).select('-password').sort({ createdAt: -1 });
      return res.json({
        success: true,
        requests: requests.map(sanitizeUser),
      });
    }

    const requests = memoryStore.users
      .filter((u) => u.role === 'admin')
      .map(sanitizeUser);

    return res.json({
      success: true,
      requests,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Sarpanch: Approve or Reject Panchayat account request
export const updatePanchayatRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'approve' or 'reject'

    if (!req.user.isSarpanch) {
      return res.status(403).json({
        success: false,
        message: 'Only the Sarpanch can approve or reject Panchayat membership requests.',
      });
    }

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be 'approve' or 'reject'.",
      });
    }

    const nextStatus = action === 'approve' ? 'approved' : 'rejected';

    if (getDBStatus()) {
      if (!isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      const targetUser = await User.findById(id);
      if (!targetUser || targetUser.role !== 'admin') {
        return res.status(404).json({ success: false, message: 'Panchayat applicant not found.' });
      }

      if (targetUser.isSarpanch) {
        return res.status(400).json({ success: false, message: 'Cannot modify the Sarpanch account.' });
      }

      targetUser.approvalStatus = nextStatus;
      targetUser.approvedBy = req.user.name;
      await targetUser.save();

      return res.json({
        success: true,
        message: `Panchayat applicant has been ${nextStatus}.`,
        user: sanitizeUser(targetUser),
      });
    }

    const targetUser = memoryStore.users.find((u) => u.id === id);
    if (!targetUser || targetUser.role !== 'admin') {
      return res.status(404).json({ success: false, message: 'Panchayat applicant not found.' });
    }

    if (targetUser.isSarpanch) {
      return res.status(400).json({ success: false, message: 'Cannot modify the Sarpanch account.' });
    }

    targetUser.approvalStatus = nextStatus;
    targetUser.approvedBy = req.user.name;

    return res.json({
      success: true,
      message: `Panchayat applicant has been ${nextStatus}.`,
      user: sanitizeUser(targetUser),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getDemoAccounts = async (req, res) => {
  try {
    if (getDBStatus()) {
      const accounts = await User.find().select('-password').limit(10);
      return res.json({
        success: true,
        accounts: accounts.map(sanitizeUser),
      });
    }

    return res.json({
      success: true,
      accounts: memoryStore.users.map(sanitizeUser),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
