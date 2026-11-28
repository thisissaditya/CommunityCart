import express from 'express';
import { upload } from '../config/cloudinary.js';
import { isCloudinaryConfigured } from '../config/env.js';

const router = express.Router();

router.post('/prescription', (req, res) => {
  upload.single('prescription')(req, res, (err) => {
    if (err) {
      const isSizeError = err.code === 'LIMIT_FILE_SIZE';
      const status = isSizeError ? 400 : err.statusCode || 400;
      return res.status(status).json({
        success: false,
        message: isSizeError ? 'File exceeds the 5 MB maximum limit.' : err.message || 'Upload failed.',
      });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No prescription file uploaded.' });
    }

    const fileUrl = isCloudinaryConfigured()
      ? req.file.path
      : `/api/uploads/prescriptions/${req.file.filename}`;

    return res.status(200).json({
      success: true,
      message: 'Prescription uploaded successfully',
      storage: isCloudinaryConfigured() ? 'cloudinary' : 'local',
      url: fileUrl,
    });
  });
});

export default router;
