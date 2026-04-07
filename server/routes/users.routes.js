import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { requireRole } from '../auth.js';

const router = Router();

// GET /api/users (admin only)
router.get('/', requireRole('admin'), (req, res) => {
  const users = db.prepare('SELECT id, username, fullName, plainPassword, role, createdAt FROM users ORDER BY id').all();
  res.json(users);
});

// POST /api/users (admin only)
router.post('/', requireRole('admin'), (req, res) => {
  const { username, fullName, role, password } = req.body;
  if (!username || !fullName || !password) return res.status(400).json({ error: 'username, fullName, and password required' });

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) return res.status(409).json({ error: 'Username already taken' });

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (username, password, plainPassword, fullName, role) VALUES (?, ?, ?, ?, ?)'
  ).run(username, hash, password, fullName, role || 'cashier');

  const user = db.prepare('SELECT id, username, fullName, plainPassword, role, createdAt FROM users WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(user);
});

// PUT /api/users/:id (admin only)
router.put('/:id', requireRole('admin'), (req, res) => {
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'User not found' });

  const { username, fullName, role, password } = req.body;
  const update = {
    username: username ?? existing.username,
    fullName: fullName ?? existing.fullName,
    role: role ?? existing.role,
  };

  if (password) {
    update.password = bcrypt.hashSync(password, 10);
    update.plainPassword = password;
    db.prepare('UPDATE users SET username=?, fullName=?, role=?, password=?, plainPassword=? WHERE id=?')
      .run(update.username, update.fullName, update.role, update.password, update.plainPassword, req.params.id);
  } else {
    db.prepare('UPDATE users SET username=?, fullName=?, role=? WHERE id=?')
      .run(update.username, update.fullName, update.role, req.params.id);
  }

  const user = db.prepare('SELECT id, username, fullName, plainPassword, role, createdAt FROM users WHERE id = ?').get(req.params.id);
  res.json(user);
});

// PUT /api/users/:id/password — change own password
router.put('/:id/password', (req, res) => {
  // Users can change their own password, admins can change anyone's
  if (req.user.id !== Number(req.params.id) && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Cannot change another user\'s password' });
  }

  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 4) return res.status(400).json({ error: 'Password must be at least 4 characters' });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Only check current password if user is changing their own
  if (req.user.id === Number(req.params.id)) {
    if (!currentPassword) return res.status(400).json({ error: 'Current password required' });
    if (!bcrypt.compareSync(currentPassword, user.password)) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
  }

  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password=?, plainPassword=? WHERE id=?').run(hash, newPassword, req.params.id);
  res.json({ success: true, message: 'Password updated' });
});

// DELETE /api/users/:id (admin only)
router.delete('/:id', requireRole('admin'), (req, res) => {
  if (req.user.id === Number(req.params.id)) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'User not found' });
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
