const config = require('../config');
const { getAIResponse } = require('./ai-chat');
const { getUserByPhone, getStatusForPhone, getWeeklyForPhone } = require('./queries');

async function handleMessage(sock, msg) {
  try {
    const jid = msg.key.remoteJid;
    const isGroup = jid.endsWith('@g.us');

    // Get message text
    const text = msg.message?.conversation
      || msg.message?.extendedTextMessage?.text
      || '';

    if (!text.trim()) return;

    const senderJid = isGroup ? msg.key.participant : jid;
    const senderName = msg.pushName || 'User';

    // Check for @AI tag in groups or private chat
    if (isGroup && text.includes(config.AI_TAG)) {
      const query = text.replace(config.AI_TAG, '').trim();
      if (query) {
        const response = await getAIResponse(query, senderName);
        await sock.sendMessage(jid, { text: response }, { quoted: msg });
      }
      return;
    }

    // Private chat: handle commands or AI
    if (!isGroup) {
      const command = text.trim().toLowerCase();

      if (command.startsWith(config.BOT_PREFIX)) {
        const cmd = command.slice(config.BOT_PREFIX.length).trim();
        await handleCommand(sock, jid, senderJid, senderName, cmd);
        return;
      }

      // Default: AI chat in private
      const response = await getAIResponse(text.trim(), senderName);
      await sock.sendMessage(jid, { text: response }, { quoted: msg });
      return;
    }

    // Group: handle commands only
    if (text.trim().startsWith(config.BOT_PREFIX)) {
      const cmd = text.trim().toLowerCase().slice(config.BOT_PREFIX.length).trim();
      await handleCommand(sock, jid, senderJid, senderName, cmd);
    }
  } catch (err) {
    console.error('[ERROR] handleMessage:', err.message);
  }
}

async function handleCommand(sock, jid, senderJid, senderName, cmd) {
  switch (cmd) {
    case 'help':
    case 'bantuan':
      await sendHelp(sock, jid);
      break;
    case 'status':
    case 'cek':
      await sendStatus(sock, jid, senderJid);
      break;
    case 'laporan':
    case 'report':
      await sendWeekly(sock, jid, senderJid);
      break;
    case 'info':
      await sendInfo(sock, jid);
      break;
    default:
      await sock.sendMessage(jid, {
        text: `Perintah tidak dikenal: *${cmd}*\nKetik *!help* untuk bantuan.`,
      });
  }
}

async function sendHelp(sock, jid) {
  const text = `🕌 *${config.BOT_NAME}*\n━━━━━━━━━━━━━━━━━━━\n\n` +
    `📋 *Perintah:*\n` +
    `*!status* - Cek absensi hari ini\n` +
    `*!laporan* - Laporan mingguan\n` +
    `*!info* - Info bot\n` +
    `*!help* - Bantuan\n\n` +
    `🤖 *AI Chat:*\n` +
    `• Di grup: tag *${config.AI_TAG}* diikuti pertanyaan\n` +
    `• Di chat pribadi: langsung kirim pesan\n\n` +
    `💡 _Absensi dilakukan melalui website_`;

  await sock.sendMessage(jid, { text });
}

async function sendStatus(sock, jid, senderJid) {
  const phone = senderJid.replace('@s.whatsapp.net', '');
  const statusText = await getStatusForPhone(phone);
  await sock.sendMessage(jid, { text: statusText });
}

async function sendWeekly(sock, jid, senderJid) {
  const phone = senderJid.replace('@s.whatsapp.net', '');
  const reportText = await getWeeklyForPhone(phone);
  await sock.sendMessage(jid, { text: reportText });
}

async function sendInfo(sock, jid) {
  const text = `ℹ️ *${config.BOT_NAME}*\n━━━━━━━━━━━━━━━━━━━\n\n` +
    `Bot ini membantu memantau absensi:\n` +
    `• Jamaah Sholat Dhuhur\n` +
    `• Kegiatan\n` +
    `• Khataman\n\n` +
    `🤖 AI Chat tersedia!\n` +
    `🌐 Absensi via website\n` +
    `📊 Laporan otomatis ke grup`;

  await sock.sendMessage(jid, { text });
}

module.exports = { handleMessage };
