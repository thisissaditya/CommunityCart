import mongoose from 'mongoose';

/**
 * Escapes special RegExp characters in user-supplied search strings.
 */
export const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Normalizes a phone string to digits only (keeping last 10 digits if Indian +91 prefix is present).
 */
export const normalizePhone = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits;
};

/**
 * Checks whether a string is a valid Mongoose ObjectId.
 */
export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Returns a clean user payload without password or sensitive internal fields.
 */
export const sanitizeUser = (user) => {
  if (!user) return null;
  const plain = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  const { password, __v, ...safe } = plain;
  return {
    ...safe,
    id: safe._id ? String(safe._id) : safe.id,
  };
};

/**
 * Case-insensitive regex query helper for Mongoose.
 */
export const buildCaseInsensitiveRegex = (value, exact = false) => {
  const escaped = escapeRegex(String(value).trim());
  return exact ? new RegExp(`^${escaped}$`, 'i') : new RegExp(escaped, 'i');
};
