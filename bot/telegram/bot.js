const TelegramBot = require('node-telegram-bot-api');
const config = require('../config');
const { getDB } = require('../database/init');
const { getUsers, getStudents, getClasses } = require('../utils/json-store');
const { formatDateID } = require('../utils/formatter');

let telegramBot = null;

function startTelegram() {
  if (!config.TELEGRAM_TOKEN) {
    console.log('[!] Telegram bot tidak dikonfigurasi (token kosong)');
    return null;
  }

  telegramBot = new TelegramBot(config.TELEGRAM_TOKEN, { polling: true });
  console.log('[✓] Telegram Bot (dev) aktif');

  telegramBot.onText(/\/start/, (msg) => {
    telegramBot.sendMessage(msg.chat.id,
      `🕌 *Absensi Sholat - Dev Bot*\n\n` +
      `Perintah:\n` +
      `/stats - Statistik hari ini\n` +
      `/users - Jumlah user\n` +
      `/students - Jumlah murid\n` +
      `/classes - Daftar kelas\n` +
      `/db_status - Status database`,
      { parse_mode: 'Markdown' }
    );
  });

  telegramBot.onText(/\/stats/, (msg) => {
    const today = new Date().toISOString().split('T')[0];
    const db = getDB();

    const jamaah = db.prepare('SELECT COUNT(*) as c FROM attendance_jamaah WHERE date = ?').get(today);
    const khataman = db.prepare('SELECT COUNT(*) as c FROM attendance_khataman WHERE date = ?').get(today);
    const kegiatan = db.prepare('SELECT COUNT(*) as c FROM attendance_kegiatan WHERE date = ?').get(today);

    telegramBot.sendMessage(msg.chat.id,
      `📊 *Statistik ${formatDateID(new Date())}*\n\n` +
      `Jamaah: ${jamaah.c} record\n` +
      `Khataman: ${khataman.c} record\n` +
      `Kegiatan: ${kegiatan.c} record`,
      { parse_mode: 'Markdown' }
    );
  });

  telegramBot.onText(/\/users/, (msg) => {
    const { users } = getUsers();
    const byRole = {};
    users.forEach(u => {
      byRole[u.role] = (byRole[u.role] || 0) + 1;
    });

    let text = `👥 *Users (${users.length})*\n\n`;
    Object.entries(byRole).forEach(([role, count]) => {
      text += `${role}: ${count}\n`;
    });

    telegramBot.sendMessage(msg.chat.id, text, { parse_mode: 'Markdown' });
  });

  telegramBot.onText(/\/students/, (msg) => {
    const { students } = getStudents();
    telegramBot.sendMessage(msg.chat.id,
      `🎓 Total murid: *${students.length}*`,
      { parse_mode: 'Markdown' }
    );
  });

  telegramBot.onText(/\/classes/, (msg) => {
    const { classes } = getClasses();
    const { students } = getStudents();

    let text = `🏫 *Daftar Kelas (${classes.length})*\n\n`;
    classes.forEach(c => {
      const count = students.filter(s => s.class_id === c.id).length;
      text += `• ${c.name}: ${count} murid\n`;
    });

    telegramBot.sendMessage(msg.chat.id, text || 'Belum ada kelas', { parse_mode: 'Markdown' });
  });

  telegramBot.onText(/\/db_status/, (msg) => {
    const db = getDB();
    const jamaah = db.prepare('SELECT COUNT(*) as c FROM attendance_jamaah').get();
    const khataman = db.prepare('SELECT COUNT(*) as c FROM attendance_khataman').get();
    const kegiatan = db.prepare('SELECT COUNT(*) as c FROM attendance_kegiatan').get();

    telegramBot.sendMessage(msg.chat.id,
      `🗄️ *Database Status*\n\n` +
      `attendance_jamaah: ${jamaah.c} rows\n` +
      `attendance_khataman: ${khataman.c} rows\n` +
      `attendance_kegiatan: ${kegiatan.c} rows`,
      { parse_mode: 'Markdown' }
    );
  });

  return telegramBot;
}

module.exports = { startTelegram };
