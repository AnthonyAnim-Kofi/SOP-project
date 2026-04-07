import express from 'express';
import cors from 'cors';
import { requireAuth } from './auth.js';
import { seedDatabase } from './db.js';

import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/products.routes.js';
import salesRoutes from './routes/sales.routes.js';
import customerRoutes from './routes/customers.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import userRoutes from './routes/users.routes.js';
import backupRoutes from './routes/backup.routes.js';

const app = express();
const PORT = process.env.PORT || 3001;

/* ── Middleware ── */
app.use(cors());
app.use(express.json({ limit: '50mb' }));

/* ── Scan Relay (phone → desktop) ── */
let scanQueue = [];

app.post('/api/scan', (req, res) => {
  const { barcode, source } = req.body;
  if (barcode) {
    scanQueue.push({ barcode, source: source || 'phone', time: Date.now() });
    if (scanQueue.length > 50) scanQueue = scanQueue.slice(-50);
    res.json({ ok: true });
  } else {
    res.status(400).json({ error: 'Missing barcode' });
  }
});

app.get('/api/scan', (req, res) => {
  const since = parseInt(req.query.since || '0');
  const newScans = scanQueue.filter(s => s.time > since);
  res.json({ scans: newScans });
});

/* ── Public routes ── */
app.use('/api/auth', authRoutes);

/* ── Protected routes (require JWT) ── */
app.use('/api/products', requireAuth, productRoutes);
app.use('/api/sales', requireAuth, salesRoutes);
app.use('/api/customers', requireAuth, customerRoutes);
app.use('/api/inventory', requireAuth, inventoryRoutes);
app.use('/api/users', requireAuth, userRoutes);
app.use('/api/backup', requireAuth, backupRoutes);

/* ── Auth/me needs requireAuth but lives under auth routes ── */
app.get('/api/auth/me', requireAuth, (req, res, next) => next());

/* ── Seed and Start ── */
seedDatabase();

app.listen(PORT, () => {
  console.log(`\n  🚀 QuickPOS API Server running on http://localhost:${PORT}`);
  console.log(`  📦 Database: server/pos.db`);
  console.log(`  🔑 Default login: admin / admin123\n`);
});
