const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getUsers, saveUsers, getRoles } = require('../utils/json-store');
const { authMiddleware, requirePermission } = require('./middleware');

const router = express.Router();

// Get all users
router.get('/', authMiddleware, requirePermission('manage_users'), (req, res) => {
  const { users } = getUsers();
  const safeUsers = users.map(({ password, ...rest }) => rest);
  res.json(safeUsers);
});

// Create user
router.post('/', authMiddleware, requirePermission('manage_users'), (req, res) => {
  const { username, password, name, role, student_id, class_id } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Username, password, dan role wajib diisi' });
  }

  const data = getUsers();
  if (data.users.find(u => u.username === username)) {
    return res.status(400).json({ error: 'Username sudah dipakai' });
  }

  const { roles } = getRoles();
  if (!roles.find(r => r.id === role)) {
    return res.status(400).json({ error: 'Role tidak ditemukan' });
  }

  const user = {
    id: uuidv4(),
    username,
    password: bcrypt.hashSync(password, 10),
    name: name || username,
    role,
    student_id: student_id || null,
    class_id: class_id || null,
    created_at: new Date().toISOString(),
  };

  data.users.push(user);
  saveUsers(data);

  const { password: _, ...safeUser } = user;
  res.status(201).json(safeUser);
});

// Update user
router.put('/:id', authMiddleware, requirePermission('manage_users'), (req, res) => {
  const data = getUsers();
  const idx = data.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User tidak ditemukan' });

  const { name, role, password, student_id, class_id } = req.body;
  if (name) data.users[idx].name = name;
  if (role) data.users[idx].role = role;
  if (student_id !== undefined) data.users[idx].student_id = student_id;
  if (class_id !== undefined) data.users[idx].class_id = class_id;
  if (password) data.users[idx].password = bcrypt.hashSync(password, 10);

  saveUsers(data);
  const { password: _, ...safeUser } = data.users[idx];
  res.json(safeUser);
});

// Delete user
router.delete('/:id', authMiddleware, requirePermission('manage_users'), (req, res) => {
  const data = getUsers();
  const idx = data.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User tidak ditemukan' });

  // Prevent deleting self
  if (data.users[idx].id === req.user.id) {
    return res.status(400).json({ error: 'Tidak bisa menghapus akun sendiri' });
  }

  data.users.splice(idx, 1);
  saveUsers(data);
  res.json({ message: 'User berhasil dihapus' });
});

module.exports = router;
