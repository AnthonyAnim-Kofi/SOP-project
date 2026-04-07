import { Router } from 'express';
import db from '../db.js';
import { seedDatabase } from '../db.js';
import { requireRole } from '../auth.js';

const router = Router();

// GET /api/backup/export (admin only)
router.get('/export', requireRole('admin'), (req, res) => {
  const data = {
    users: db.prepare('SELECT * FROM users').all(),
    products: db.prepare('SELECT * FROM products').all(),
    customers: db.prepare('SELECT * FROM customers').all(),
    sales: db.prepare('SELECT * FROM sales').all(),
    saleItems: db.prepare('SELECT * FROM sale_items').all(),
    inventory: db.prepare('SELECT * FROM inventory').all(),
    payments: db.prepare('SELECT * FROM payments').all(),
    exportDate: new Date().toISOString(),
  };
  res.json(data);
});

// POST /api/backup/import (admin only)
router.post('/import', requireRole('admin'), (req, res) => {
  const data = req.body;
  if (!data || !data.users) return res.status(400).json({ error: 'Invalid backup data' });

  try {
    const doImport = db.transaction(() => {
      // Clear all tables
      db.prepare('DELETE FROM payments').run();
      db.prepare('DELETE FROM sale_items').run();
      db.prepare('DELETE FROM inventory').run();
      db.prepare('DELETE FROM sales').run();
      db.prepare('DELETE FROM customers').run();
      db.prepare('DELETE FROM products').run();
      db.prepare('DELETE FROM users').run();

      // Re-insert data
      if (data.users) {
        const stmt = db.prepare('INSERT INTO users (id, username, password, plainPassword, fullName, role, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)');
        for (const u of data.users) stmt.run(u.id, u.username, u.password, u.plainPassword, u.fullName, u.role, u.createdAt);
      }
      if (data.products) {
        const stmt = db.prepare('INSERT INTO products (id, name, category, barcode, price, quantity, supplier, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        for (const p of data.products) stmt.run(p.id, p.name, p.category, p.barcode, p.price, p.quantity, p.supplier, p.image);
      }
      if (data.customers) {
        const stmt = db.prepare('INSERT INTO customers (id, name, phone, email, address, loyaltyPoints, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)');
        for (const c of data.customers) stmt.run(c.id, c.name, c.phone, c.email, c.address, c.loyaltyPoints, c.createdAt);
      }
      if (data.sales) {
        const stmt = db.prepare('INSERT INTO sales (id, date, userId, customerId, total, subtotal, tax, discount, paymentMethod, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        for (const s of data.sales) stmt.run(s.id, s.date, s.userId, s.customerId, s.total, s.subtotal, s.tax, s.discount, s.paymentMethod, s.status);
      }
      if (data.saleItems) {
        const stmt = db.prepare('INSERT INTO sale_items (id, saleId, productId, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?, ?)');
        for (const si of data.saleItems) stmt.run(si.id, si.saleId, si.productId, si.quantity, si.price, si.subtotal);
      }
      if (data.inventory) {
        const stmt = db.prepare('INSERT INTO inventory (id, productId, adjustment, reason, date) VALUES (?, ?, ?, ?, ?)');
        for (const inv of data.inventory) stmt.run(inv.id, inv.productId, inv.adjustment, inv.reason, inv.date);
      }
      if (data.payments) {
        const stmt = db.prepare('INSERT INTO payments (id, saleId, method, amount, change, date) VALUES (?, ?, ?, ?, ?, ?)');
        for (const p of data.payments) stmt.run(p.id, p.saleId, p.method, p.amount, p.change, p.date);
      }
    });
    doImport();
    res.json({ success: true, message: 'Data restored successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Import failed: ' + err.message });
  }
});

// POST /api/backup/reset (admin only)
router.post('/reset', requireRole('admin'), (req, res) => {
  try {
    db.prepare('DELETE FROM payments').run();
    db.prepare('DELETE FROM sale_items').run();
    db.prepare('DELETE FROM inventory').run();
    db.prepare('DELETE FROM sales').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM products').run();
    db.prepare('DELETE FROM users').run();
    seedDatabase();
    res.json({ success: true, message: 'Database reset and re-seeded' });
  } catch (err) {
    res.status(500).json({ error: 'Reset failed: ' + err.message });
  }
});

// GET /api/backup/stats — table counts for the backup page
router.get('/stats', (req, res) => {
  const stats = {
    users: db.prepare('SELECT COUNT(*) as count FROM users').get().count,
    products: db.prepare('SELECT COUNT(*) as count FROM products').get().count,
    customers: db.prepare('SELECT COUNT(*) as count FROM customers').get().count,
    sales: db.prepare('SELECT COUNT(*) as count FROM sales').get().count,
    saleItems: db.prepare('SELECT COUNT(*) as count FROM sale_items').get().count,
    inventory: db.prepare('SELECT COUNT(*) as count FROM inventory').get().count,
    payments: db.prepare('SELECT COUNT(*) as count FROM payments').get().count,
  };
  res.json(stats);
});

export default router;
