const jwt = require('jsonwebtoken');
const config = require('../config');
const { findUserById, findRoleById } = require('../utils/json-store');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token tidak ditemukan' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    const user = findUserById(decoded.id);
    if (!user) return res.status(401).json({ error: 'User tidak ditemukan' });

    req.user = user;
    req.userRole = findRoleById(user.role);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token tidak valid' });
  }
}

function requirePermission(...permissions) {
  return (req, res, next) => {
    if (!req.userRole) return res.status(403).json({ error: 'Role tidak ditemukan' });

    // Dev has all permissions
    if (req.userRole.permissions.includes('*')) return next();

    const hasPermission = permissions.some(p => req.userRole.permissions.includes(p));
    if (!hasPermission) {
      return res.status(403).json({ error: 'Tidak memiliki akses' });
    }
    next();
  };
}

module.exports = { authMiddleware, requirePermission };
