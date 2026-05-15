const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getKegiatan, saveKegiatan } = require('../utils/json-store');
const { authMiddleware, requirePermission } = require('./middleware');

const router = express.Router();

// Get all kegiatan
router.get('/', authMiddleware, (req, res) => {
  const { kegiatan } = getKegiatan();
  res.json(kegiatan);
});

// Create kegiatan
router.post('/', authMiddleware, requirePermission('manage_kegiatan'), (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Nama kegiatan wajib diisi' });

  const data = getKegiatan();
  const item = {
    id: uuidv4(),
    name,
    description: description || '',
    active: true,
    created_by: req.user.id,
    created_at: new Date().toISOString(),
  };

  data.kegiatan.push(item);
  saveKegiatan(data);
  res.status(201).json(item);
});

// Update kegiatan
router.put('/:id', authMiddleware, requirePermission('manage_kegiatan'), (req, res) => {
  const data = getKegiatan();
  const idx = data.kegiatan.findIndex(k => k.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Kegiatan tidak ditemukan' });

  const { name, description, active } = req.body;
  if (name) data.kegiatan[idx].name = name;
  if (description !== undefined) data.kegiatan[idx].description = description;
  if (active !== undefined) data.kegiatan[idx].active = active;

  saveKegiatan(data);
  res.json(data.kegiatan[idx]);
});

// Delete kegiatan
router.delete('/:id', authMiddleware, requirePermission('manage_kegiatan'), (req, res) => {
  const data = getKegiatan();
  const idx = data.kegiatan.findIndex(k => k.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Kegiatan tidak ditemukan' });

  data.kegiatan.splice(idx, 1);
  saveKegiatan(data);
  res.json({ message: 'Kegiatan berhasil dihapus' });
});

module.exports = router;
