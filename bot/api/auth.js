const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { getUsers, saveUsers, findUserByUsername, findRoleById } = require('../utils/json-store');
const { authMiddleware } = require('./middleware');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username dan password wajib diisi' });
  }

  const user = findUserByUsername(username);
  if (!user) return res.status(401).json({ error: 'Username atau password salah' });

  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) return res.status(401).json({ error: 'Username atau password salah' });

  const role = findRoleById(user.role);
  const token = jwt.sign({ id: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: '7d' });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      roleName: role ? role.name : user.role,
      permissions: role ? role.permissions : [],
      dashboard_features: role ? role.dashboard_features : [],
    },
  });
});

// Get current user info
router.get('/me', authMiddleware, (req, res) => {
  const role = findRoleById(req.user.role);
  res.json({
    id: req.user.id,
    username: req.user.username,
    name: req.user.name,
    role: req.user.role,
    roleName: role ? role.name : req.user.role,
    permissions: role ? role.permissions : [],
    dashboard_features: role ? role.dashboard_features : [],
    student_id: req.user.student_id || null,
    class_id: req.user.class_id || null,
  });
});

// Change password
router.post('/change-password', authMiddleware, (req, res) => {
  const { old_password, new_password } = req.body;
  if (!old_password || !new_password) {
    return res.status(400).json({ error: 'Password lama dan baru wajib diisi' });
  }

  const valid = bcrypt.compareSync(old_password, req.user.password);
  if (!valid) return res.status(400).json({ error: 'Password lama salah' });

  const data = getUsers();
  const idx = data.users.findIndex(u => u.id === req.user.id);
  data.users[idx].password = bcrypt.hashSync(new_password, 10);
  saveUsers(data);

  res.json({ message: 'Password berhasil diubah' });
});

// Setup initial dev account (only works if no users exist)
router.post('/setup', (req, res) => {
  const data = getUsers();
  if (data.users.length > 0) {
    return res.status(400).json({ error: 'Setup sudah dilakukan' });
  }

  const { username, password, name } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username dan password wajib diisi' });
  }

  const user = {
    id: uuidv4(),
    username,
    password: bcrypt.hashSync(password, 10),
    name: name || 'Developer',
    role: 'dev',
    created_at: new Date().toISOString(),
  };

  data.users.push(user);
  saveUsers(data);

  const token = jwt.sign({ id: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: '7d' });

  res.json({
    message: 'Akun dev berhasil dibuat',
    token,
    user: { id: user.id, username: user.username, name: user.name, role: user.role },
  });
});

module.exports = router;
