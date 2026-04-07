import { Router } from 'express';
import db from '../db.js';

const router = Router();

// GET /api/customers
router.get('/', (req, res) => {
  const customers = db.prepare('SELECT * FROM customers ORDER BY name').all();
  res.json(customers);
});

// POST /api/customers
router.post('/', (req, res) => {
  const { name, phone, email, address, loyaltyPoints } = req.body;
  if (!name) return res.status(400).json({ error: 'Customer name is required' });
  const result = db.prepare(
    'INSERT INTO customers (name, phone, email, address, loyaltyPoints) VALUES (?, ?, ?, ?, ?)'
  ).run(name, phone || null, email || null, address || null, loyaltyPoints || 0);
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(customer);
});

// PUT /api/customers/:id
router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Customer not found' });
  const { name, phone, email, address, loyaltyPoints } = req.body;
  db.prepare(
    'UPDATE customers SET name=?, phone=?, email=?, address=?, loyaltyPoints=? WHERE id=?'
  ).run(
    name ?? existing.name, phone ?? existing.phone, email ?? existing.email,
    address ?? existing.address, loyaltyPoints ?? existing.loyaltyPoints, req.params.id
  );
  const updated = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// DELETE /api/customers/:id
router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Customer not found' });
  db.prepare('DELETE FROM customers WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
