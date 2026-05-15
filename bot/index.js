const config = require('./config');
const { initDatabase } = require('./database/init');
const { getRoles } = require('./utils/json-store');
const { startWhatsApp } = require('./whatsapp/bot');
const { startTelegram } = require('./telegram/bot');
const { startAPIServer } = require('./api/server');

async function main() {
  console.log('╔══════════════════════════════════════════╗');
  console.log('║   🕌 Absensi Sholat - Server & Bot       ║');
  console.log('╚══════════════════════════════════════════╝');
  console.log('');

  // 1. Init database
  initDatabase();

  // 2. Init default roles
  getRoles();
  console.log('[✓] Roles loaded');

  // 3. Start WhatsApp bot
  let waSock = null;
  try {
    waSock = await startWhatsApp();
  } catch (err) {
    console.error('[!] WhatsApp gagal start:', err.message);
    console.log('[!] API server tetap berjalan tanpa WhatsApp');
  }

  // 4. Start API server (pass WhatsApp socket)
  startAPIServer(waSock);

  // 5. Start Telegram bot (dev only)
  if (config.TELEGRAM_TOKEN) {
    startTelegram();
  } else {
    console.log('[!] Telegram bot tidak aktif (TELEGRAM_TOKEN kosong)');
  }

  console.log('\n[✓] Semua service berjalan!');
  console.log(`[✓] API: http://localhost:${config.API_PORT}`);
  console.log('[✓] Buka website dan arahkan ke API URL di atas\n');
}

main().catch(err => {
  console.error('[FATAL]', err);
  process.exit(1);
});
