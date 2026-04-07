import { Router } from 'express';
import db from '../db.js';
import { requireRole } from '../auth.js';

const router = Router();

// GET /api/inventory — inventory adjustment history
router.get('/', (req, res) => {
  const logs = db.prepare('SELECT * FROM inventory ORDER BY id DESC').all();
  res.json(logs);
});

// POST /api/inventory/adjust (admin, manager)
router.post('/adjust', requireRole('admin', 'manager'), (req, res) => {
  const { productId, adjustment, reason } = req.body;
  if (!productId || adjustment === undefined) return res.status(400).json({ error: 'productId and adjustment required' });

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const newQty = Math.max(0, product.quantity + adjustment);

  const doAdjust = db.transaction(() => {
    db.prepare('UPDATE products SET quantity = ? WHERE id = ?').run(newQty, productId);
    db.prepare('INSERT INTO inventory (productId, adjustment, reason) VALUES (?, ?, ?)').run(
      productId, adjustment, reason || 'Manual adjustment'
    );
  });
  doAdjust();

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  res.json(updated);
});

export default router;
