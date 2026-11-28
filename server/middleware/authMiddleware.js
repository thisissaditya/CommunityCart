import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getDBStatus } from '../config/db.js';
import { getJwtSecret } from '../config/env.js';
import { memoryStore } from '../config/memoryStore.js';
import { isValidObjectId, sanitizeUser } from '../utils/helpers.js';

const loadUserFromTokenPayload = async (decoded) => {
  if (!decoded?.id) return null;

  if (getDBStatus()) {
    if (!isValidObjectId(decoded.id)) return null;
    const user = await User.findById(decoded.id).select('-password');
    return user ? sanitizeUser(user) : null;
  }

  const memUser = memoryStore.users.find((u) => u.id === decoded.id);
  return memUser ? sanitizeUser(memUser) : null;
};

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in to continue.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is missing.',
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await loadUserFromTokenPayload(decoded);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Session is no longer valid. Please sign in again.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === 'TokenExpiredError'
          ? 'Session expired. Please sign in again.'
          : 'Invalid authentication token.',
    });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) {
        const decoded = jwt.verify(token, getJwtSecret());
        const user = await loadUserFromTokenPayload(decoded);
        if (user) req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
};

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Requires ${allowedRoles.join(' or ')} role.`,
    });
  }

  next();
};
