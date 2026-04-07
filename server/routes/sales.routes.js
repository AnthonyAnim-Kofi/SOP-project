import { Router } from 'express';
import db from '../db.js';

const router = Router();

// GET /api/sales
router.get('/', (req, res) => {
  const sales = db.prepare('SELECT * FROM sales ORDER BY id DESC').all();
  res.json(sales);
});

// GET /api/sales/:id — with items and payments
router.get('/:id', (req, res) => {
  const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
  if (!sale) return res.status(404).json({ error: 'Sale not found' });
  sale.items = db.prepare('SELECT * FROM sale_items WHERE saleId = ?').all(sale.id);
  sale.payments = db.prepare('SELECT * FROM payments WHERE saleId = ?').all(sale.id);
  res.json(sale);
});

// GET /api/sale-items — all sale items (for receipts / reports)
router.get('/data/items', (req, res) => {
  const items = db.prepare('SELECT * FROM sale_items').all();
  res.json(items);
});

// GET /api/sale-payments — all payments
router.get('/data/payments', (req, res) => {
  const payments = db.prepare('SELECT * FROM payments').all();
  res.json(payments);
});

// POST /api/sales — Create a sale (atomic transaction)
router.post('/', async (req, res) => {
  const { items, splits, customerId, subtotal, tax, discount, total, paymentMethod } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'Sale must have at least one item' });

  // 1. Verify any Paystack transactions on the server using the secret key
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
  if (splits && splits.length > 0) {
    for (const split of splits) {
      if (split.paystackRef) {
        if (!paystackSecret) {
          return res.status(500).json({ error: 'Server missing PAYSTACK_SECRET_KEY to verify payment!' });
        }
        try {
          const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${split.paystackRef}`, {
            headers: { Authorization: `Bearer ${paystackSecret}` }
          });
          const verifyData = await verifyRes.json();

          if (!verifyData.status || verifyData.data.status !== 'success') {
            return res.status(400).json({ error: `Payment verification failed for Ref: ${split.paystackRef}. Transaction not successful.` });
          }
          
          // Verify amount (Paystack returns pesewas/kobo)
          const paidAmount = verifyData.data.amount / 100;
          if (Math.abs(paidAmount - parseFloat(split.amount)) > 0.05) {
            return res.status(400).json({ error: `Amount mismatch for Ref ${split.paystackRef}. Expected ${split.amount}, found ${paidAmount}.` });
          }
        } catch (err) {
          return res.status(500).json({ error: 'Failed to communicate with Paystack API.' });
        }
      }
    }
  }

  const createSale = db.transaction(() => {
    // 1. Insert the sale record
    const saleResult = db.prepare(
      'INSERT INTO sales (date, userId, customerId, total, subtotal, tax, discount, paymentMethod, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      new Date().toISOString(),
      req.user.id,
      customerId || null,
      total,
      subtotal || 0,
      tax || 0,
      discount || 0,
      paymentMethod || 'cash',
      'completed'
    );
    const saleId = saleResult.lastInsertRowid;

    // 2. Insert sale items and decrement stock
    const insertItem = db.prepare(
      'INSERT INTO sale_items (saleId, productId, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?)'
    );
    const decrementStock = db.prepare('UPDATE products SET quantity = MAX(0, quantity - ?) WHERE id = ?');

    for (const item of items) {
      insertItem.run(saleId, item.productId, item.quantity, item.price, item.subtotal);
      decrementStock.run(item.quantity, item.productId);
    }

    // 3. Insert payment records
    if (splits && splits.length > 0) {
      const insertPayment = db.prepare(
        'INSERT INTO payments (saleId, method, amount, change, date) VALUES (?, ?, ?, ?, ?)'
      );
      for (const split of splits) {
        const changeAmount = split.method === 'cash' ? Math.max(0, (parseFloat(split.amount) || 0) - total) : 0;
        insertPayment.run(saleId, split.method, parseFloat(split.amount) || 0, changeAmount, new Date().toISOString());
      }
    }

    // 4. Award loyalty points if customer is set
    if (customerId) {
      const points = Math.floor(total);
      db.prepare('UPDATE customers SET loyaltyPoints = loyaltyPoints + ? WHERE id = ?').run(points, customerId);
    }

    return saleId;
  });

  try {
    const saleId = createSale();
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId);
    sale.items = db.prepare('SELECT * FROM sale_items WHERE saleId = ?').all(saleId);
    sale.payments = db.prepare('SELECT * FROM payments WHERE saleId = ?').all(saleId);
    res.status(201).json(sale);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create sale: ' + err.message });
  }
});

export default router;
