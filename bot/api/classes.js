const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getClasses, saveClasses, getStudents } = require('../utils/json-store');
const { authMiddleware, requirePermission } = require('./middleware');

const router = express.Router();

// Get all classes
router.get('/', authMiddleware, (req, res) => {
  const { classes } = getClasses();
  const { students } = getStudents();

  // Add student count to each class
  const withCount = classes.map(c => ({
    ...c,
    student_count: students.filter(s => s.class_id === c.id).length,
  }));

  res.json(withCount);
});

// Create class
router.post('/', authMiddleware, requirePermission('manage_classes'), (req, res) => {
  const { name, tingkat } = req.body;
  if (!name) return res.status(400).json({ error: 'Nama kelas wajib diisi' });

  const data = getClasses();
  const id = name.toLowerCase().replace(/\s+/g, '-');

  if (data.classes.find(c => c.id === id)) {
    return res.status(400).json({ error: 'Kelas sudah ada' });
  }

  const kelas = {
    id,
    name,
    tingkat: tingkat || name,
    created_at: new Date().toISOString(),
  };

  data.classes.push(kelas);
  saveClasses(data);
  res.status(201).json(kelas);
});

// Update class
router.put('/:id', authMiddleware, requirePermission('manage_classes'), (req, res) => {
  const data = getClasses();
  const idx = data.classes.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Kelas tidak ditemukan' });

  const { name, tingkat } = req.body;
  if (name) data.classes[idx].name = name;
  if (tingkat) data.classes[idx].tingkat = tingkat;

  saveClasses(data);
  res.json(data.classes[idx]);
});

// Delete class
router.delete('/:id', authMiddleware, requirePermission('manage_classes'), (req, res) => {
  const data = getClasses();
  const idx = data.classes.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Kelas tidak ditemukan' });

  data.classes.splice(idx, 1);
  saveClasses(data);
  res.json({ message: 'Kelas berhasil dihapus' });
});

module.exports = router;
