const express = require('express');
const { getRoles, saveRoles } = require('../utils/json-store');
const { authMiddleware, requirePermission } = require('./middleware');

const router = express.Router();

// All available permission options
const ALL_PERMISSIONS = [
  { id: 'manage_users', label: 'Kelola User' },
  { id: 'manage_roles', label: 'Kelola Role' },
  { id: 'manage_students', label: 'Kelola Murid' },
  { id: 'manage_classes', label: 'Kelola Kelas' },
  { id: 'manage_kegiatan', label: 'Kelola Kegiatan' },
  { id: 'attendance_jamaah', label: 'Absensi Jamaah' },
  { id: 'attendance_kegiatan', label: 'Absensi Kegiatan' },
  { id: 'attendance_khataman', label: 'Absensi Khataman' },
  { id: 'view_reports', label: 'Lihat Laporan' },
  { id: 'view_own', label: 'Lihat Data Sendiri' },
  { id: 'settings', label: 'Pengaturan' },
  { id: 'wa_bot', label: 'WhatsApp Bot' },
  { id: 'telegram_bot', label: 'Telegram Bot' },
];

// Get all roles
router.get('/', authMiddleware, (req, res) => {
  const { roles } = getRoles();
  res.json(roles);
});

// Get available permissions
router.get('/permissions', authMiddleware, requirePermission('manage_roles'), (req, res) => {
  res.json(ALL_PERMISSIONS);
});

// Create role
router.post('/', authMiddleware, requirePermission('manage_roles'), (req, res) => {
  const { id, name, permissions, dashboard_features } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'ID dan nama role wajib diisi' });

  const data = getRoles();
  if (data.roles.find(r => r.id === id)) {
    return res.status(400).json({ error: 'Role ID sudah ada' });
  }

  const role = {
    id,
    name,
    permissions: permissions || [],
    dashboard_features: dashboard_features || permissions || [],
  };

  data.roles.push(role);
  saveRoles(data);
  res.status(201).json(role);
});

// Update role
router.put('/:id', authMiddleware, requirePermission('manage_roles'), (req, res) => {
  if (req.params.id === 'dev') {
    return res.status(400).json({ error: 'Role dev tidak bisa diubah' });
  }

  const data = getRoles();
  const idx = data.roles.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Role tidak ditemukan' });

  const { name, permissions, dashboard_features } = req.body;
  if (name) data.roles[idx].name = name;
  if (permissions) data.roles[idx].permissions = permissions;
  if (dashboard_features) data.roles[idx].dashboard_features = dashboard_features;

  saveRoles(data);
  res.json(data.roles[idx]);
});

// Delete role
router.delete('/:id', authMiddleware, requirePermission('manage_roles'), (req, res) => {
  if (['dev', 'absensi', 'murid'].includes(req.params.id)) {
    return res.status(400).json({ error: 'Role bawaan tidak bisa dihapus' });
  }

  const data = getRoles();
  const idx = data.roles.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Role tidak ditemukan' });

  data.roles.splice(idx, 1);
  saveRoles(data);
  res.json({ message: 'Role berhasil dihapus' });
});

module.exports = router;
