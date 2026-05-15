const config = require('../config');
const { formatHijri } = require('./hijriah');

function formatDateID(date) {
  const d = new Date(date);
  return `${config.DAYS_ID[d.getDay()]}, ${d.getDate()} ${config.MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatJamaahReport({ className, date, students, totalStudents, pengabsen }) {
  const d = new Date(date);
  const dateStr = formatDateID(d);
  const hijriStr = formatHijri(d);

  const hadir = students.filter(s => s.status === 'hadir');
  const ghoib = totalStudents - hadir.length;

  let text = `*Assalamu'alaikum*\n`;
  text += `*Subhanallah Alhamdulillah Astaghfirullah*\n\n`;
  text += `🚨Data absensi jamaah Kelas ${className} pada ${dateStr} / ${hijriStr} :\n\n`;

  hadir.forEach((s, i) => {
    text += `${i + 1}. ${s.name}\n`;
  });

  if (hadir.length === 0) {
    text += `_(Tidak ada yang hadir)_\n`;
  }

  text += `\nJumlah murid ${totalStudents}\n`;
  text += `Total Hadir : ${hadir.length}\n`;
  text += `Total Ghoib : ${ghoib}\n\n`;
  text += `Pengabsen : ${pengabsen}\n\n`;
  text += `Sekian Terimakasih 👋`;

  return text;
}

function formatKhatamanReport({ className, date, students, totalStudents }) {
  const d = new Date(date);
  const dateStr = formatDateID(d);
  const hijriStr = formatHijri(d);

  const hadir = students.filter(s => s.status === 'hadir');
  const izin = students.filter(s => s.status === 'izin');
  const respondedIds = students.map(s => s.student_id);
  const tanpaKeterangan = totalStudents - hadir.length - izin.length;

  let text = `*Assalamualaikum*\n`;
  text += `*Subhanallah Alhamdulillah Astaghfirullah*\n\n`;
  text += `🚨Data absensi Khataman ${className} Pada ${dateStr} / ${hijriStr} :\n\n`;

  text += `HADIR ✅ :\n\n`;
  if (hadir.length > 0) {
    hadir.forEach((s, i) => {
      text += `${i + 1}. ${s.name}\n`;
    });
  } else {
    text += `_(Belum ada)_\n`;
  }

  text += `\nIZIN ⚠️ :\n\n`;
  if (izin.length > 0) {
    izin.forEach((s, i) => {
      text += `${i + 1}. NAMA : ${s.name}\n`;
      text += `   ALASAN : ${s.alasan || '-'}\n`;
    });
  } else {
    text += `_(Tidak ada)_\n`;
  }

  text += `\nTOTAL MURID: ${totalStudents}\n`;
  text += `TOTAL MURID TANPA KETERANGAN : ${tanpaKeterangan}`;

  return text;
}

function formatKegiatanReport({ kegiatanName, className, date, students, totalStudents, pengabsen }) {
  const d = new Date(date);
  const dateStr = formatDateID(d);
  const hijriStr = formatHijri(d);

  const hadir = students.filter(s => s.status === 'hadir');
  const izin = students.filter(s => s.status === 'izin');
  const ghoib = totalStudents - hadir.length - izin.length;

  let text = `*Assalamu'alaikum*\n`;
  text += `*Subhanallah Alhamdulillah Astaghfirullah*\n\n`;
  text += `🚨Data absensi ${kegiatanName} Kelas ${className} pada ${dateStr} / ${hijriStr} :\n\n`;

  text += `HADIR ✅ :\n`;
  hadir.forEach((s, i) => { text += `${i + 1}. ${s.name}\n`; });
  if (hadir.length === 0) text += `_(Tidak ada)_\n`;

  text += `\nIZIN ⚠️ :\n`;
  izin.forEach((s, i) => {
    text += `${i + 1}. ${s.name} - ${s.alasan || '-'}\n`;
  });
  if (izin.length === 0) text += `_(Tidak ada)_\n`;

  text += `\nJumlah murid ${totalStudents}\n`;
  text += `Total Hadir : ${hadir.length}\n`;
  text += `Total Izin : ${izin.length}\n`;
  text += `Total Ghoib : ${ghoib}\n\n`;
  text += `Pengabsen : ${pengabsen}\n\n`;
  text += `Sekian Terimakasih 👋`;

  return text;
}

module.exports = {
  formatDateID,
  formatJamaahReport,
  formatKhatamanReport,
  formatKegiatanReport,
};
