const config = require('../config');
const { getDB } = require('../database/init');
const { getUsers, findStudentById, findClassById } = require('../utils/json-store');
const { formatDateID } = require('../utils/formatter');

function normalizePhone(phone) {
  let clean = phone.replace(/[^0-9]/g, '');
  if (clean.startsWith('62')) clean = '0' + clean.substring(2);
  return clean;
}

function findUserByPhone(phone) {
  const normalized = normalizePhone(phone);
  const { users } = getUsers();

  // Check if any user has a matching student with this phone
  // For now, we match based on the username pattern or a phone field
  // This is a simplified lookup
  return users.find(u => {
    if (u.phone === normalized || u.phone === phone) return true;
    return false;
  }) || null;
}

async function getStatusForPhone(phone) {
  const user = findUserByPhone(phone);
  const today = new Date().toISOString().split('T')[0];
  const dateStr = formatDateID(new Date());

  if (!user || !user.student_id) {
    return `❌ Nomor ini belum terdaftar sebagai murid.\n\nSilakan hubungi admin untuk mendaftarkan nomor WhatsApp Anda.`;
  }

  const db = getDB();
  const student = findStudentById(user.student_id);
  const kelas = findClassById(user.class_id);
  const studentName = student ? student.name : user.name;
  const className = kelas ? kelas.name : '-';

  // Get today's attendance
  const jamaah = db.prepare(
    'SELECT * FROM attendance_jamaah WHERE student_id = ? AND date = ?'
  ).get(user.student_id, today);

  const khataman = db.prepare(
    'SELECT * FROM attendance_khataman WHERE student_id = ? AND date = ?'
  ).get(user.student_id, today);

  let text = `🕌 *Status Absensi Hari Ini*\n`;
  text += `📅 ${dateStr}\n`;
  text += `👤 ${studentName} (${className})\n`;
  text += `━━━━━━━━━━━━━━━━━━━\n\n`;
  text += `Jamaah Dhuhur: ${jamaah ? (jamaah.status === 'hadir' ? '✅ Hadir' : '❌ Ghoib') : '⬜ Belum diabsen'}\n`;
  text += `Khataman: ${khataman ? (khataman.status === 'hadir' ? '✅ Hadir' : khataman.status === 'izin' ? '⚠️ Izin' : '❌ Tidak hadir') : '⬜ Belum mengisi'}\n`;

  return text;
}

async function getWeeklyForPhone(phone) {
  const user = findUserByPhone(phone);

  if (!user || !user.student_id) {
    return `❌ Nomor ini belum terdaftar sebagai murid.`;
  }

  const db = getDB();
  const student = findStudentById(user.student_id);
  const studentName = student ? student.name : user.name;

  const today = new Date();
  const startOfWeek = new Date(today);
  const day = startOfWeek.getDay();
  startOfWeek.setDate(startOfWeek.getDate() - (day === 0 ? 6 : day - 1));
  const startDate = startOfWeek.toISOString().split('T')[0];
  const endDate = today.toISOString().split('T')[0];

  const jamaahRows = db.prepare(
    'SELECT * FROM attendance_jamaah WHERE student_id = ? AND date >= ? AND date <= ?'
  ).all(user.student_id, startDate, endDate);

  const khatamanRows = db.prepare(
    'SELECT * FROM attendance_khataman WHERE student_id = ? AND date >= ? AND date <= ?'
  ).all(user.student_id, startDate, endDate);

  const jamaahHadir = jamaahRows.filter(r => r.status === 'hadir').length;
  const khatamanHadir = khatamanRows.filter(r => r.status === 'hadir').length;

  let text = `📊 *Laporan Mingguan*\n`;
  text += `👤 ${studentName}\n`;
  text += `━━━━━━━━━━━━━━━━━━━\n\n`;

  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(d.getDate() + i);
    if (d > today) break;

    const ds = d.toISOString().split('T')[0];
    const dayName = config.DAYS_ID[d.getDay()];

    const j = jamaahRows.find(r => r.date === ds);
    const k = khatamanRows.find(r => r.date === ds);

    text += `*${dayName}* (${d.getDate()}/${d.getMonth() + 1})\n`;
    text += `  Jamaah: ${j ? (j.status === 'hadir' ? '✅' : '❌') : '⬜'} `;
    text += `Khataman: ${k ? (k.status === 'hadir' ? '✅' : k.status === 'izin' ? '⚠️' : '❌') : '⬜'}\n`;
  }

  text += `\n━━━━━━━━━━━━━━━━━━━\n`;
  text += `📊 Jamaah hadir: ${jamaahHadir} hari\n`;
  text += `📊 Khataman hadir: ${khatamanHadir} hari`;

  return text;
}

module.exports = { getStatusForPhone, getWeeklyForPhone };
