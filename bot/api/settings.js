const express = require('express');
const { getSettings, saveSettings } = require('../utils/json-store');
const { authMiddleware, requirePermission } = require('./middleware');

const router = express.Router();

// Get settings
router.get('/', authMiddleware, requirePermission('settings'), (req, res) => {
  res.json(getSettings());
});

// Update settings
router.put('/', authMiddleware, requirePermission('settings'), (req, res) => {
  const current = getSettings();
  const updated = { ...current, ...req.body };
  saveSettings(updated);
  res.json(updated);
});

// Set WhatsApp group for a class
router.put('/wa-group/:classId', authMiddleware, requirePermission('settings'), (req, res) => {
  const { group_jid } = req.body;
  if (!group_jid) return res.status(400).json({ error: 'group_jid wajib diisi' });

  const settings = getSettings();
  if (!settings.whatsapp_groups) settings.whatsapp_groups = {};
  settings.whatsapp_groups[req.params.classId] = group_jid;
  saveSettings(settings);

  res.json({ message: `Grup WhatsApp untuk ${req.params.classId} berhasil diatur` });
});

// Get WhatsApp groups list (from bot)
router.get('/wa-groups', authMiddleware, requirePermission('settings'), async (req, res) => {
  if (!req.waSock) return res.json([]);

  try {
    const groups = await req.waSock.groupFetchAllParticipating();
    const list = Object.values(groups).map(g => ({
      jid: g.id,
      name: g.subject,
      participants: g.participants?.length || 0,
    }));
    res.json(list);
  } catch (err) {
    res.json([]);
  }
});

module.exports = router;
