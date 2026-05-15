const Database = require('better-sqlite3');
const path = require('path');
const config = require('../config');
const fs = require('fs');

let db = null;

function initDatabase() {
  const dbDir = path.dirname(config.DB_PATH);
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

  db = new Database(config.DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS attendance_jamaah (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'hadir',
      pengabsen_id TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(student_id, date)
    );

    CREATE TABLE IF NOT EXISTS attendance_kegiatan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      kegiatan_id TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'hadir',
      alasan TEXT,
      pengabsen_id TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(student_id, kegiatan_id, date)
    );

    CREATE TABLE IF NOT EXISTS attendance_khataman (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'hadir',
      alasan TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(student_id, date)
    );

    CREATE INDEX IF NOT EXISTS idx_jamaah_date ON attendance_jamaah(date);
    CREATE INDEX IF NOT EXISTS idx_jamaah_class ON attendance_jamaah(class_id, date);
    CREATE INDEX IF NOT EXISTS idx_kegiatan_date ON attendance_kegiatan(date);
    CREATE INDEX IF NOT EXISTS idx_kegiatan_class ON attendance_kegiatan(class_id, date);
    CREATE INDEX IF NOT EXISTS idx_khataman_date ON attendance_khataman(date);
    CREATE INDEX IF NOT EXISTS idx_khataman_class ON attendance_khataman(class_id, date);
  `);

  console.log('[✓] Database SQLite siap');
  return db;
}

function getDB() {
  if (!db) throw new Error('Database belum diinisialisasi');
  return db;
}

module.exports = { initDatabase, getDB };
