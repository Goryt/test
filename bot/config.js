// Bot Configuration
module.exports = {
  // Supabase credentials (ganti dengan milik Anda)
  SUPABASE_URL: process.env.SUPABASE_URL || 'https://YOUR_SUPABASE_URL.supabase.co',
  SUPABASE_KEY: process.env.SUPABASE_KEY || 'YOUR_SUPABASE_SERVICE_ROLE_KEY',

  // Bot settings
  BOT_NAME: 'Absensi Sholat Bot',
  BOT_PREFIX: '!',

  // Prayer names
  PRAYERS: ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'],
  PRAYER_LABELS: {
    subuh: 'Subuh',
    dzuhur: 'Dzuhur',
    ashar: 'Ashar',
    maghrib: 'Maghrib',
    isya: 'Isya',
  },

  // Prayer reminder times (WIB / UTC+7)
  REMINDER_TIMES: {
    subuh: '04:25',
    dzuhur: '11:55',
    ashar: '15:10',
    maghrib: '17:55',
    isya: '19:10',
  },

  // Days in Indonesian
  DAYS_ID: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  MONTHS_ID: [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ],
};
