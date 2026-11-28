import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { isCloudinaryConfigured } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '../uploads');
const PRESCRIPTIONS_DIR = path.join(LOCAL_UPLOADS_DIR, 'prescriptions');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
]);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.pdf']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

let storage;

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: 'communitycart_prescriptions',
      allowed_formats: ['jpg', 'png', 'jpeg', 'pdf'],
      resource_type: 'auto',
    },
  });
} else {
  fs.mkdirSync(PRESCRIPTIONS_DIR, { recursive: true });
  storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, PRESCRIPTIONS_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
      const uniqueName = `rx-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`;
      cb(null, uniqueName);
    },
  });
}

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    const err = new Error('Invalid file format. Only PNG, JPG, JPEG, and PDF files are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }
  return cb(null, true);
};

export const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter,
});

export { cloudinary };
