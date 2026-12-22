import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';
import { config, integrations } from './config.js';
import { db } from './db/index.js';
import { seedDatabase } from './db/seed.js';

import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import cakeBookingRoutes from './routes/cakeBookings.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import deliveryRoutes from './routes/delivery.js';
import engagementRoutes from './routes/engagement.js';
import adminRoutes from './routes/admin.js';
import uploadRoutes from './routes/uploads.js';

const app = express();

// Security & Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false });
app.use('/api', apiLimiter);

// Static uploads
fs.mkdirSync(config.uploadsDir, { recursive: true });
app.use('/uploads', express.static(config.uploadsDir));

// Health & integration status
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'SHIVAM BAKERY API',
    dbMode: db.mode,
    integrations,
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/cake-bookings', cakeBookingRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/engagement', engagementRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/uploads', uploadRoutes);

// Serve built React frontend in production
if (fs.existsSync(config.clientDistDir)) {
  app.use(express.static(config.clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(config.clientDistDir, 'index.html'));
  });
}

// 404 & Error Handler
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.path}` });
  }
  res.status(404).send('Not found');
});

app.use((err, _req, res, _next) => {
  console.error('[api error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'An unexpected server error occurred.',
  });
});

async function start() {
  try {
    await seedDatabase();
  } catch (err) {
    console.error('[startup] Seed check failed:', err.message);
  }
  app.listen(config.port, () => {
    console.log(`
╔══════════════════════════════════════════════════════╗
║   SHIVAM BAKERY API running on http://localhost:${config.port}  ║
║   Database Mode : ${db.mode.padEnd(34)} ║
║   Razorpay      : ${(integrations.razorpay ? 'LIVE' : 'SANDBOX').padEnd(34)} ║
║   WhatsApp API  : ${(integrations.whatsappCloudApi ? 'CLOUD API' : 'WA.ME + LOG').padEnd(34)} ║
║   Google Maps   : ${(integrations.googleMaps ? 'API KEY SET' : 'EMBED + LINKS').padEnd(34)} ║
╚══════════════════════════════════════════════════════╝
    `);
  });
}

start();
