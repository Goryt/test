const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  Browsers,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const { Boom } = require('@hapi/boom');
const cron = require('node-cron');
const qrcode = require('qrcode-terminal');

const config = require('./config');
const { initSupabase, getSupabase } = require('./utils/supabase');
const { handleMessage } = require('./handlers/message');
const { setupReminders } = require('./handlers/reminder');

const logger = pino({ level: 'silent' });

async function startBot() {
  console.log('╔══════════════════════════════════════╗');
  console.log('║     🕌 Absensi Sholat WhatsApp Bot   ║');
  console.log('╚══════════════════════════════════════╝');
  console.log('');

  // Initialize Supabase
  initSupabase();
  console.log('[✓] Supabase connected');

  // Auth state
  const { state, saveCreds } = await useMultiFileAuthState('./auth_session');

  // Create socket
  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    logger,
    browser: Browsers.ubuntu('Chrome'),
  });

  // Handle connection updates
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n[!] Scan QR Code berikut dengan WhatsApp:');
      qrcode.generate(qr, { small: true });
      console.log('');
    }

    if (connection === 'close') {
      const shouldReconnect =
        lastDisconnect?.error instanceof Boom &&
        lastDisconnect.error.output?.statusCode !== DisconnectReason.loggedOut;

      console.log('[!] Koneksi terputus:', lastDisconnect?.error?.message);

      if (shouldReconnect) {
        console.log('[~] Menghubungkan ulang...');
        startBot();
      } else {
        console.log('[x] Logged out. Hapus folder auth_session dan restart.');
      }
    }

    if (connection === 'open') {
      console.log('[✓] Bot WhatsApp terhubung!');
      console.log('[✓] Siap menerima perintah.');
      console.log('');

      // Setup prayer reminders
      setupReminders(sock);
    }
  });

  // Save credentials on update
  sock.ev.on('creds.update', saveCreds);

  // Handle incoming messages
  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      if (!msg.key.fromMe && msg.message) {
        await handleMessage(sock, msg);
      }
    }
  });
}

// Start the bot
startBot().catch(console.error);
