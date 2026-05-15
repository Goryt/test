const path = require('path');

module.exports = {
  // Server
  API_PORT: process.env.API_PORT || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'absensi-sholat-secret-key-change-this',

  // Data paths
  DATA_DIR: path.join(__dirname, 'data'),
  DB_PATH: path.join(__dirname, 'database', 'attendance.db'),

  // WhatsApp
  WA_SESSION_DIR: path.join(__dirname, 'auth_session'),

  // Telegram (dev only)
  TELEGRAM_TOKEN: process.env.TELEGRAM_TOKEN || '',
  TELEGRAM_DEV_CHAT_ID: process.env.TELEGRAM_DEV_CHAT_ID || '',

  // AI Chatbot
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || 'llama-3.1-8b-instant',
  AI_PROVIDER: process.env.AI_PROVIDER || 'groq',

  // Bot settings
  BOT_NAME: 'Absensi Bot',
  BOT_PREFIX: '!',
  AI_TAG: '@AI',

  // Days & Months in Indonesian
  DAYS_ID: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  MONTHS_ID: [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ],

  // Default roles
  DEFAULT_ROLES: [
    {
      id: 'dev',
      name: 'Developer',
      permissions: ['*'],
      dashboard_features: [
        'manage_users', 'manage_roles', 'manage_students',
        'manage_classes', 'manage_kegiatan', 'attendance_jamaah',
        'attendance_kegiatan', 'attendance_khataman', 'view_reports',
        'settings', 'wa_bot', 'telegram_bot',
      ],
    },
    {
      id: 'absensi',
      name: 'Pengabsen',
      permissions: ['attendance_jamaah', 'attendance_kegiatan', 'view_reports'],
      dashboard_features: ['attendance_jamaah', 'attendance_kegiatan', 'view_reports'],
    },
    {
      id: 'murid',
      name: 'Murid',
      permissions: ['attendance_khataman', 'view_own'],
      dashboard_features: ['attendance_khataman', 'view_own'],
    },
  ],
};
