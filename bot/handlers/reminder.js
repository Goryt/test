const cron = require('node-cron');
const config = require('../config');
const {
  getAllUsersWithPhone,
  getTodayAttendance,
  phoneToJid,
} = require('../utils/supabase');

function setupReminders(sock) {
  console.log('[✓] Mengatur pengingat sholat...');

  // Setup reminder for each prayer time
  Object.entries(config.REMINDER_TIMES).forEach(([prayer, time]) => {
    const [hour, minute] = time.split(':');
    const label = config.PRAYER_LABELS[prayer];

    // Cron: minute hour * * * (setiap hari)
    cron.schedule(`${minute} ${hour} * * *`, async () => {
      console.log(`[~] Mengirim pengingat ${label}...`);
      await sendPrayerReminder(sock, prayer, label);
    }, {
      timezone: 'Asia/Jakarta',
    });

    console.log(`  ⏰ ${label}: ${time} WIB`);
  });

  // Daily summary at 21:00 WIB
  cron.schedule('0 21 * * *', async () => {
    console.log('[~] Mengirim ringkasan harian...');
    await sendDailySummary(sock);
  }, {
    timezone: 'Asia/Jakarta',
  });

  console.log('  📋 Ringkasan harian: 21:00 WIB');
  console.log('[✓] Pengingat berhasil diatur!\n');
}

async function sendPrayerReminder(sock, prayer, label) {
  try {
    const users = await getAllUsersWithPhone();

    const reminderText = `🕌 *Pengingat Sholat ${label}*\n\n` +
      `Assalamu'alaikum,\n` +
      `Waktunya sholat ${label} telah tiba.\n\n` +
      `_"Sesungguhnya sholat itu mencegah dari perbuatan keji dan mungkar"_\n` +
      `_(QS. Al-Ankabut: 45)_\n\n` +
      `💡 Jangan lupa catat absensi di website!`;

    for (const user of users) {
      try {
        const jid = phoneToJid(user.phone_number);
        await sock.sendMessage(jid, { text: reminderText });
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (err) {
        console.error(`[ERROR] Gagal kirim ke ${user.full_name}:`, err.message);
      }
    }

    console.log(`[✓] Pengingat ${label} terkirim ke ${users.length} pengguna`);
  } catch (err) {
    console.error('[ERROR] sendPrayerReminder:', err.message);
  }
}

async function sendDailySummary(sock) {
  try {
    const users = await getAllUsersWithPhone();
    const today = new Date();
    const dateStr = `${config.DAYS_ID[today.getDay()]}, ${today.getDate()} ${config.MONTHS_ID[today.getMonth()]}`;

    for (const user of users) {
      try {
        const attendance = await getTodayAttendance(user.id);
        const attendedPrayers = attendance.map(a => a.prayer);

        let summaryText = `📋 *Ringkasan Sholat Hari Ini*\n`;
        summaryText += `📅 ${dateStr}\n`;
        summaryText += `━━━━━━━━━━━━━━━━━━━\n\n`;

        config.PRAYERS.forEach(prayer => {
          const label = config.PRAYER_LABELS[prayer];
          const isAttended = attendedPrayers.includes(prayer);
          summaryText += `${isAttended ? '✅' : '❌'} ${label}\n`;
        });

        summaryText += `\n━━━━━━━━━━━━━━━━━━━\n`;
        summaryText += `📊 Total: *${attendance.length}/5*\n`;

        if (attendance.length === 5) {
          summaryText += `\n🎉 _Alhamdulillah, sempurna hari ini!_`;
        } else {
          const missing = config.PRAYERS
            .filter(p => !attendedPrayers.includes(p))
            .map(p => config.PRAYER_LABELS[p]);
          summaryText += `\n⚠️ _Belum tercatat: ${missing.join(', ')}_`;
          summaryText += `\n\n💡 _Masih bisa catat di website jika sudah sholat._`;
        }

        const jid = phoneToJid(user.phone_number);
        await sock.sendMessage(jid, { text: summaryText });
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (err) {
        console.error(`[ERROR] Summary ${user.full_name}:`, err.message);
      }
    }

    console.log(`[✓] Ringkasan harian terkirim ke ${users.length} pengguna`);
  } catch (err) {
    console.error('[ERROR] sendDailySummary:', err.message);
  }
}

module.exports = { setupReminders };
