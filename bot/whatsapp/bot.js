const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  Browsers,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const config = require('../config');
const { handleMessage } = require('./handler');

const logger = pino({ level: 'silent' });
let sock = null;

async function startWhatsApp() {
  console.log('[~] Memulai WhatsApp Bot...');

  const { state, saveCreds } = await useMultiFileAuthState(config.WA_SESSION_DIR);

  sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    logger,
    browser: Browsers.ubuntu('Chrome'),
  });

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n[!] Scan QR Code berikut dengan WhatsApp:');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      console.log('[!] WhatsApp terputus:', lastDisconnect?.error?.message);

      if (shouldReconnect) {
        console.log('[~] Menghubungkan ulang...');
        setTimeout(() => startWhatsApp(), 3000);
      } else {
        console.log('[x] Logged out. Hapus folder auth_session dan restart.');
      }
    }

    if (connection === 'open') {
      console.log('[✓] WhatsApp Bot terhubung!');
    }
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      if (!msg.key.fromMe && msg.message) {
        await handleMessage(sock, msg);
      }
    }
  });

  return sock;
}

function getWASock() {
  return sock;
}

module.exports = { startWhatsApp, getWASock };
