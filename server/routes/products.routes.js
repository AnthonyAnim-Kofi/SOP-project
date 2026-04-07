import { Router } from 'express';
import db from '../db.js';
import { requireRole } from '../auth.js';

const router = Router();

// GET /api/products
router.get('/', (req, res) => {
  const products = db.prepare('SELECT * FROM products ORDER BY name').all();
  res.json(products);
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// POST /api/products (admin, manager)
router.post('/', requireRole('admin', 'manager'), (req, res) => {
  const { name, category, barcode, price, quantity, supplier, image } = req.body;
  if (!name) return res.status(400).json({ error: 'Product name is required' });
  const result = db.prepare(
    'INSERT INTO products (name, category, barcode, price, quantity, supplier, image) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(name, category || null, barcode || null, price || 0, quantity || 0, supplier || null, image || null);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(product);
});

// PUT /api/products/:id (admin, manager)
router.put('/:id', requireRole('admin', 'manager'), (req, res) => {
  const { name, category, barcode, price, quantity, supplier, image } = req.body;
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  db.prepare(
    'UPDATE products SET name=?, category=?, barcode=?, price=?, quantity=?, supplier=?, image=? WHERE id=?'
  ).run(
    name ?? existing.name,
    category ?? existing.category,
    barcode ?? existing.barcode,
    price ?? existing.price,
    quantity ?? existing.quantity,
    supplier ?? existing.supplier,
    image ?? existing.image,
    req.params.id
  );
  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// DELETE /api/products/:id (admin, manager)
router.delete('/:id', requireRole('admin', 'manager'), (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
