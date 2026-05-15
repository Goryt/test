const express = require('express');
const { getDB } = require('../database/init');
const { getStudents, getClasses, getKegiatan, getSettings, findStudentById, findClassById } = require('../utils/json-store');
const { formatJamaahReport, formatKhatamanReport, formatKegiatanReport } = require('../utils/formatter');
const { authMiddleware, requirePermission } = require('./middleware');

const router = express.Router();

// ========== JAMAAH SHOLAT DHUHUR ==========

// Submit jamaah attendance (by Absensi role)
router.post('/jamaah', authMiddleware, requirePermission('attendance_jamaah'), (req, res) => {
  const { class_id, date, attendance } = req.body;
  // attendance = [{ student_id, status: 'hadir'|'ghoib' }]
  if (!class_id || !date || !Array.isArray(attendance)) {
    return res.status(400).json({ error: 'class_id, date, dan attendance wajib diisi' });
  }

  const db = getDB();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO attendance_jamaah (student_id, class_id, date, status, pengabsen_id)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((items) => {
    for (const item of items) {
      stmt.run(item.student_id, class_id, date, item.status, req.user.id);
    }
  });

  insertMany(attendance);

  // Auto-send to WhatsApp group
  sendJamaahToWhatsApp(req.waSock, class_id, date, req.user.name);

  res.json({ message: 'Absensi jamaah berhasil disimpan', count: attendance.length });
});

// Get jamaah attendance
router.get('/jamaah', authMiddleware, (req, res) => {
  const { class_id, date } = req.query;
  if (!date) return res.status(400).json({ error: 'Parameter date wajib' });

  const db = getDB();
  let rows;
  if (class_id) {
    rows = db.prepare('SELECT * FROM attendance_jamaah WHERE class_id = ? AND date = ?').all(class_id, date);
  } else {
    rows = db.prepare('SELECT * FROM attendance_jamaah WHERE date = ?').all(date);
  }

  // Enrich with student names
  const enriched = rows.map(r => {
    const student = findStudentById(r.student_id);
    return { ...r, student_name: student ? student.name : 'Unknown' };
  });

  res.json(enriched);
});

// ========== ABSENSI KEGIATAN ==========

// Submit kegiatan attendance (by Absensi role)
router.post('/kegiatan', authMiddleware, requirePermission('attendance_kegiatan'), (req, res) => {
  const { class_id, kegiatan_id, date, attendance } = req.body;
  if (!class_id || !kegiatan_id || !date || !Array.isArray(attendance)) {
    return res.status(400).json({ error: 'class_id, kegiatan_id, date, dan attendance wajib diisi' });
  }

  const db = getDB();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO attendance_kegiatan (student_id, class_id, kegiatan_id, date, status, alasan, pengabsen_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((items) => {
    for (const item of items) {
      stmt.run(item.student_id, class_id, kegiatan_id, date, item.status, item.alasan || null, req.user.id);
    }
  });

  insertMany(attendance);

  // Auto-send to WhatsApp
  sendKegiatanToWhatsApp(req.waSock, class_id, kegiatan_id, date, req.user.name);

  res.json({ message: 'Absensi kegiatan berhasil disimpan', count: attendance.length });
});

// Get kegiatan attendance
router.get('/kegiatan', authMiddleware, (req, res) => {
  const { class_id, kegiatan_id, date } = req.query;
  if (!date) return res.status(400).json({ error: 'Parameter date wajib' });

  const db = getDB();
  let query = 'SELECT * FROM attendance_kegiatan WHERE date = ?';
  const params = [date];

  if (class_id) { query += ' AND class_id = ?'; params.push(class_id); }
  if (kegiatan_id) { query += ' AND kegiatan_id = ?'; params.push(kegiatan_id); }

  const rows = db.prepare(query).all(...params);
  const enriched = rows.map(r => {
    const student = findStudentById(r.student_id);
    return { ...r, student_name: student ? student.name : 'Unknown' };
  });

  res.json(enriched);
});

// ========== ABSENSI KHATAMAN (Self-fill by Murid) ==========

// Submit khataman attendance (by Murid)
router.post('/khataman', authMiddleware, requirePermission('attendance_khataman'), (req, res) => {
  const { date, status, alasan } = req.body;
  if (!date || !status) {
    return res.status(400).json({ error: 'date dan status wajib diisi' });
  }

  const studentId = req.user.student_id;
  const classId = req.user.class_id;
  if (!studentId || !classId) {
    return res.status(400).json({ error: 'Akun Anda belum terhubung dengan data murid' });
  }

  const db = getDB();
  db.prepare(`
    INSERT OR REPLACE INTO attendance_khataman (student_id, class_id, date, status, alasan)
    VALUES (?, ?, ?, ?, ?)
  `).run(studentId, classId, date, status, alasan || null);

  // Auto-send updated khataman report to WhatsApp
  sendKhatamanToWhatsApp(req.waSock, classId, date);

  res.json({ message: 'Absensi khataman berhasil disimpan' });
});

// Get khataman attendance
router.get('/khataman', authMiddleware, (req, res) => {
  const { class_id, date } = req.query;
  if (!date) return res.status(400).json({ error: 'Parameter date wajib' });

  const db = getDB();
  let rows;
  if (class_id) {
    rows = db.prepare('SELECT * FROM attendance_khataman WHERE class_id = ? AND date = ?').all(class_id, date);
  } else if (req.user.student_id) {
    rows = db.prepare('SELECT * FROM attendance_khataman WHERE student_id = ? AND date = ?').all(req.user.student_id, date);
  } else {
    rows = db.prepare('SELECT * FROM attendance_khataman WHERE date = ?').all(date);
  }

  const enriched = rows.map(r => {
    const student = findStudentById(r.student_id);
    return { ...r, student_name: student ? student.name : 'Unknown' };
  });

  res.json(enriched);
});

// ========== REPORTS ==========

router.get('/report/summary', authMiddleware, requirePermission('view_reports'), (req, res) => {
  const { date, class_id } = req.query;
  if (!date) return res.status(400).json({ error: 'Parameter date wajib' });

  const db = getDB();

  const jamaah = class_id
    ? db.prepare('SELECT * FROM attendance_jamaah WHERE class_id = ? AND date = ?').all(class_id, date)
    : db.prepare('SELECT * FROM attendance_jamaah WHERE date = ?').all(date);

  const khataman = class_id
    ? db.prepare('SELECT * FROM attendance_khataman WHERE class_id = ? AND date = ?').all(class_id, date)
    : db.prepare('SELECT * FROM attendance_khataman WHERE date = ?').all(date);

  const kegiatan = class_id
    ? db.prepare('SELECT * FROM attendance_kegiatan WHERE class_id = ? AND date = ?').all(class_id, date)
    : db.prepare('SELECT * FROM attendance_kegiatan WHERE date = ?').all(date);

  res.json({
    jamaah: { total: jamaah.length, hadir: jamaah.filter(j => j.status === 'hadir').length },
    khataman: { total: khataman.length, hadir: khataman.filter(k => k.status === 'hadir').length },
    kegiatan: { total: kegiatan.length, hadir: kegiatan.filter(k => k.status === 'hadir').length },
  });
});

// ========== WhatsApp Senders ==========

async function sendJamaahToWhatsApp(sock, classId, date, pengabsenName) {
  if (!sock) return;
  try {
    const settings = getSettings();
    const groupJid = settings.whatsapp_groups?.[classId];
    if (!groupJid) return;

    const kelas = findClassById(classId);
    const db = getDB();
    const rows = db.prepare('SELECT * FROM attendance_jamaah WHERE class_id = ? AND date = ?').all(classId, date);

    const students = rows
      .filter(r => r.status === 'hadir')
      .map(r => {
        const s = findStudentById(r.student_id);
        return { ...r, name: s ? s.name : 'Unknown' };
      });

    const { students: allStudents } = getStudents();
    const classStudents = allStudents.filter(s => s.class_id === classId);

    const text = formatJamaahReport({
      className: kelas ? kelas.name : classId,
      date,
      students,
      totalStudents: classStudents.length,
      pengabsen: pengabsenName,
    });

    await sock.sendMessage(groupJid, { text });
    console.log(`[✓] Laporan jamaah ${classId} terkirim ke grup`);
  } catch (err) {
    console.error('[ERROR] Send jamaah report:', err.message);
  }
}

async function sendKhatamanToWhatsApp(sock, classId, date) {
  if (!sock) return;
  try {
    const settings = getSettings();
    const groupJid = settings.whatsapp_groups?.[classId];
    if (!groupJid) return;

    const kelas = findClassById(classId);
    const db = getDB();
    const rows = db.prepare('SELECT * FROM attendance_khataman WHERE class_id = ? AND date = ?').all(classId, date);

    const students = rows.map(r => {
      const s = findStudentById(r.student_id);
      return { ...r, name: s ? s.name : 'Unknown' };
    });

    const { students: allStudents } = getStudents();
    const classStudents = allStudents.filter(s => s.class_id === classId);

    const text = formatKhatamanReport({
      className: kelas ? kelas.name : classId,
      date,
      students,
      totalStudents: classStudents.length,
    });

    await sock.sendMessage(groupJid, { text });
    console.log(`[✓] Laporan khataman ${classId} terkirim ke grup`);
  } catch (err) {
    console.error('[ERROR] Send khataman report:', err.message);
  }
}

async function sendKegiatanToWhatsApp(sock, classId, kegiatanId, date, pengabsenName) {
  if (!sock) return;
  try {
    const settings = getSettings();
    const groupJid = settings.whatsapp_groups?.[classId];
    if (!groupJid) return;

    const kelas = findClassById(classId);
    const { kegiatan } = getKegiatan();
    const keg = kegiatan.find(k => k.id === kegiatanId);

    const db = getDB();
    const rows = db.prepare(
      'SELECT * FROM attendance_kegiatan WHERE class_id = ? AND kegiatan_id = ? AND date = ?'
    ).all(classId, kegiatanId, date);

    const students = rows.map(r => {
      const s = findStudentById(r.student_id);
      return { ...r, name: s ? s.name : 'Unknown' };
    });

    const { students: allStudents } = getStudents();
    const classStudents = allStudents.filter(s => s.class_id === classId);

    const text = formatKegiatanReport({
      kegiatanName: keg ? keg.name : 'Kegiatan',
      className: kelas ? kelas.name : classId,
      date,
      students,
      totalStudents: classStudents.length,
      pengabsen: pengabsenName,
    });

    await sock.sendMessage(groupJid, { text });
    console.log(`[✓] Laporan kegiatan ${classId} terkirim ke grup`);
  } catch (err) {
    console.error('[ERROR] Send kegiatan report:', err.message);
  }
}

module.exports = router;
