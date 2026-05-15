const config = require('../config');
const {
  getUserByPhone,
  getTodayAttendance,
  getWeeklyAttendance,
  normalizePhone,
} = require('../utils/supabase');

async function handleMessage(sock, msg) {
  try {
    const jid = msg.key.remoteJid;

    // Get message text
    const text = msg.message?.conversation
      || msg.message?.extendedTextMessage?.text
      || '';

    if (!text) return;

    const command = text.trim().toLowerCase();

    // Only process commands starting with prefix
    if (!command.startsWith(config.BOT_PREFIX)) return;

    const cmd = command.slice(config.BOT_PREFIX.length).trim();

    // Extract phone number from JID
    const phone = jid.replace('@s.whatsapp.net', '');

    switch (cmd) {
      case 'help':
      case 'bantuan':
        await sendHelp(sock, jid);
        break;

      case 'status':
      case 'cek':
        await sendStatus(sock, jid, phone);
        break;

      case 'laporan':
      case 'report':
        await sendWeeklyReport(sock, jid, phone);
        break;

      case 'info':
        await sendInfo(sock, jid);
        break;

      default:
        await sock.sendMessage(jid, {
          text: `❌ Perintah tidak dikenal: *${cmd}*\n\nKetik *!help* untuk melihat daftar perintah.`,
        });
    }
  } catch (err) {
    console.error('[ERROR] Handle message:', err.message);
  }
}

async function sendHelp(sock, jid) {
  const helpText = `🕌 *${config.BOT_NAME}*\n` +
    `━━━━━━━━━━━━━━━━━━━\n\n` +
    `📋 *Daftar Perintah:*\n\n` +
    `*!status* - Cek absensi sholat hari ini\n` +
    `*!laporan* - Laporan absensi mingguan\n` +
    `*!info* - Informasi tentang bot\n` +
    `*!help* - Tampilkan bantuan ini\n\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `💡 _Absensi dilakukan melalui website._\n` +
    `🌐 _Buka website untuk mencatat sholat._`;

  await sock.sendMessage(jid, { text: helpText });
}

async function sendStatus(sock, jid, phone) {
  const user = await getUserByPhone(phone);

  if (!user) {
    await sock.sendMessage(jid, {
      text: '❌ Nomor WhatsApp Anda belum terdaftar.\n\n' +
        'Silakan daftar melalui website dan pastikan nomor WhatsApp Anda benar.',
    });
    return;
  }

  const attendance = await getTodayAttendance(user.id);
  const attendedPrayers = attendance.map(a => a.prayer);
  const today = new Date();
  const dateStr = `${config.DAYS_ID[today.getDay()]}, ${today.getDate()} ${config.MONTHS_ID[today.getMonth()]} ${today.getFullYear()}`;

  let statusText = `🕌 *Absensi Sholat Hari Ini*\n`;
  statusText += `📅 ${dateStr}\n`;
  statusText += `👤 ${user.full_name}\n`;
  statusText += `━━━━━━━━━━━━━━━━━━━\n\n`;

  config.PRAYERS.forEach(prayer => {
    const label = config.PRAYER_LABELS[prayer];
    const isAttended = attendedPrayers.includes(prayer);
    statusText += `${isAttended ? '✅' : '⬜'} ${label}\n`;
  });

  statusText += `\n━━━━━━━━━━━━━━━━━━━\n`;
  statusText += `📊 Total: *${attendance.length}/5* sholat\n`;

  if (attendance.length === 5) {
    statusText += `\n🎉 _Alhamdulillah, semua sholat tercatat!_`;
  } else if (attendance.length === 0) {
    statusText += `\n⚠️ _Belum ada sholat yang tercatat hari ini._`;
  } else {
    const remaining = config.PRAYERS
      .filter(p => !attendedPrayers.includes(p))
      .map(p => config.PRAYER_LABELS[p]);
    statusText += `\n📌 _Belum tercatat: ${remaining.join(', ')}_`;
  }

  await sock.sendMessage(jid, { text: statusText });
}

async function sendWeeklyReport(sock, jid, phone) {
  const user = await getUserByPhone(phone);

  if (!user) {
    await sock.sendMessage(jid, {
      text: '❌ Nomor WhatsApp Anda belum terdaftar.\n\n' +
        'Silakan daftar melalui website dan pastikan nomor WhatsApp Anda benar.',
    });
    return;
  }

  const weeklyData = await getWeeklyAttendance(user.id);

  // Group by date
  const grouped = {};
  weeklyData.forEach(record => {
    if (!grouped[record.date]) grouped[record.date] = [];
    grouped[record.date].push(record.prayer);
  });

  // Get dates for current week
  const today = new Date();
  const startOfWeek = new Date(today);
  const day = startOfWeek.getDay();
  startOfWeek.setDate(startOfWeek.getDate() - (day === 0 ? 6 : day - 1));

  let reportText = `🕌 *Laporan Mingguan*\n`;
  reportText += `👤 ${user.full_name}\n`;
  reportText += `━━━━━━━━━━━━━━━━━━━\n\n`;

  let totalAttended = 0;
  let totalDays = 0;

  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(date.getDate() + i);

    if (date > today) break;

    totalDays++;
    const dateStr = date.toISOString().split('T')[0];
    const dayName = config.DAYS_ID[date.getDay()];
    const dayAttendance = grouped[dateStr] || [];
    totalAttended += dayAttendance.length;

    const progressBar = config.PRAYERS.map(p =>
      dayAttendance.includes(p) ? '🟢' : '⚪'
    ).join('');

    reportText += `*${dayName}* (${date.getDate()}/${date.getMonth() + 1})\n`;
    reportText += `${progressBar} ${dayAttendance.length}/5\n\n`;
  }

  const maxPossible = totalDays * 5;
  const percentage = maxPossible > 0 ? Math.round((totalAttended / maxPossible) * 100) : 0;

  reportText += `━━━━━━━━━━━━━━━━━━━\n`;
  reportText += `📊 *Ringkasan:*\n`;
  reportText += `• Total: ${totalAttended}/${maxPossible} sholat\n`;
  reportText += `• Persentase: ${percentage}%\n`;
  reportText += `• Rata-rata: ${(totalAttended / totalDays).toFixed(1)}/5 per hari\n`;

  if (percentage === 100) {
    reportText += `\n🏆 _Masya Allah, sempurna minggu ini!_`;
  } else if (percentage >= 80) {
    reportText += `\n💪 _Bagus! Terus tingkatkan!_`;
  } else if (percentage >= 50) {
    reportText += `\n📈 _Ayo tingkatkan lagi minggu depan!_`;
  } else {
    reportText += `\n🤲 _Semangat! Allah selalu memberi kemudahan._`;
  }

  await sock.sendMessage(jid, { text: reportText });
}

async function sendInfo(sock, jid) {
  const infoText = `ℹ️ *Tentang ${config.BOT_NAME}*\n` +
    `━━━━━━━━━━━━━━━━━━━\n\n` +
    `Bot ini membantu Anda memantau absensi sholat 5 waktu.\n\n` +
    `🌐 *Website:* Catat absensi sholat Anda\n` +
    `🤖 *Bot:* Cek status & laporan via WhatsApp\n` +
    `⏰ *Pengingat:* Notifikasi otomatis setiap waktu sholat\n\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `_Powered by Supabase & Baileys_`;

  await sock.sendMessage(jid, { text: infoText });
}

module.exports = { handleMessage };
