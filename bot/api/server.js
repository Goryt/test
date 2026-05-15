const express = require('express');
const cors = require('cors');
const config = require('../config');
const authRoutes = require('./auth');
const usersRoutes = require('./users');
const rolesRoutes = require('./roles');
const studentsRoutes = require('./students');
const classesRoutes = require('./classes');
const kegiatanRoutes = require('./kegiatan');
const attendanceRoutes = require('./attendance');
const settingsRoutes = require('./settings');

function startAPIServer(waSock) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Attach WhatsApp socket to requests
  app.use((req, res, next) => {
    req.waSock = waSock;
    next();
  });

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/roles', rolesRoutes);
  app.use('/api/students', studentsRoutes);
  app.use('/api/classes', classesRoutes);
  app.use('/api/kegiatan', kegiatanRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/settings', settingsRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', bot: !!waSock });
  });

  app.listen(config.API_PORT, () => {
    console.log(`[✓] API Server berjalan di port ${config.API_PORT}`);
  });

  return app;
}

module.exports = { startAPIServer };
