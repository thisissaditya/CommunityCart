import './config/env.js';
import express from 'express';
import cors from 'cors';
import { connectDB, getDBStatus } from './config/db.js';
import { LOCAL_UPLOADS_DIR } from './config/cloudinary.js';
import { isCloudinaryConfigured } from './config/env.js';

import authRoutes from './routes/authRoutes.js';
import storeRoutes from './routes/storeRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import orderRoutes from './routes/orderRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

// Security headers
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Middleware
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || !allowedOrigins || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.statusCode = 403;
      return cb(err, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Serve locally uploaded prescriptions when Cloudinary is not configured
app.use('/api/uploads', express.static(LOCAL_UPLOADS_DIR));
app.use('/uploads', express.static(LOCAL_UPLOADS_DIR));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/upload', uploadRoutes);

// System Health & Status Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'CommunityCart Unified Rural Platform API',
    timestamp: new Date().toISOString(),
    database: getDBStatus() ? 'connected (MongoDB)' : 'active (resilient in-memory store)',
    uploads: isCloudinaryConfigured() ? 'cloudinary' : 'local-disk',
    version: '1.1.0',
  });
});

// Root API Welcome
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'CommunityCart Backend Service is active and running.',
    health: '/api/health',
  });
});

// 404 JSON Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON request payload.' });
  }
  const status = err.statusCode || err.status || 500;
  return res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

// Initialize Database & Server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log('=================================================');
    console.log(`🚀 CommunityCart API Server running on port ${PORT}`);
    console.log(`🌐 Health endpoint: http://localhost:${PORT}/api/health`);
    console.log('=================================================');
  });
});
