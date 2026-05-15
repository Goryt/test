const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getStudents, saveStudents } = require('../utils/json-store');
const { authMiddleware, requirePermission } = require('./middleware');

const router = express.Router();

// Get all students (with optional class filter)
router.get('/', authMiddleware, (req, res) => {
  const { students } = getStudents();
  const { class_id } = req.query;
  if (class_id) {
    return res.json(students.filter(s => s.class_id === class_id));
  }
  res.json(students);
});

// Get student by ID
router.get('/:id', authMiddleware, (req, res) => {
  const { students } = getStudents();
  const student = students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ error: 'Murid tidak ditemukan' });
  res.json(student);
});

// Create student
router.post('/', authMiddleware, requirePermission('manage_students'), (req, res) => {
  const { name, class_id, nis } = req.body;
  if (!name || !class_id) {
    return res.status(400).json({ error: 'Nama dan kelas wajib diisi' });
  }

  const data = getStudents();
  const student = {
    id: uuidv4(),
    name,
    class_id,
    nis: nis || '',
    created_at: new Date().toISOString(),
  };

  data.students.push(student);
  saveStudents(data);
  res.status(201).json(student);
});

// Bulk create students
router.post('/bulk', authMiddleware, requirePermission('manage_students'), (req, res) => {
  const { students: newStudents } = req.body;
  if (!Array.isArray(newStudents) || newStudents.length === 0) {
    return res.status(400).json({ error: 'Data murid harus berupa array' });
  }

  const data = getStudents();
  const created = [];

  for (const s of newStudents) {
    if (!s.name || !s.class_id) continue;
    const student = {
      id: uuidv4(),
      name: s.name,
      class_id: s.class_id,
      nis: s.nis || '',
      created_at: new Date().toISOString(),
    };
    data.students.push(student);
    created.push(student);
  }

  saveStudents(data);
  res.status(201).json({ message: `${created.length} murid berhasil ditambahkan`, students: created });
});

// Update student
router.put('/:id', authMiddleware, requirePermission('manage_students'), (req, res) => {
  const data = getStudents();
  const idx = data.students.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Murid tidak ditemukan' });

  const { name, class_id, nis } = req.body;
  if (name) data.students[idx].name = name;
  if (class_id) data.students[idx].class_id = class_id;
  if (nis !== undefined) data.students[idx].nis = nis;

  saveStudents(data);
  res.json(data.students[idx]);
});

// Delete student
router.delete('/:id', authMiddleware, requirePermission('manage_students'), (req, res) => {
  const data = getStudents();
  const idx = data.students.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Murid tidak ditemukan' });

  data.students.splice(idx, 1);
  saveStudents(data);
  res.json({ message: 'Murid berhasil dihapus' });
});

module.exports = router;
