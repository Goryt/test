const fs = require('fs');
const path = require('path');
const config = require('../config');

function ensureDataDir() {
  if (!fs.existsSync(config.DATA_DIR)) {
    fs.mkdirSync(config.DATA_DIR, { recursive: true });
  }
}

function readJSON(filename) {
  ensureDataDir();
  const filePath = path.join(config.DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

function writeJSON(filename, data) {
  ensureDataDir();
  const filePath = path.join(config.DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// --- Users ---
function getUsers() {
  return readJSON('users.json') || { users: [] };
}

function saveUsers(data) {
  writeJSON('users.json', data);
}

function findUserByUsername(username) {
  const { users } = getUsers();
  return users.find(u => u.username === username) || null;
}

function findUserById(id) {
  const { users } = getUsers();
  return users.find(u => u.id === id) || null;
}

// --- Roles ---
function getRoles() {
  const data = readJSON('roles.json');
  if (!data) {
    const defaultData = { roles: config.DEFAULT_ROLES };
    writeJSON('roles.json', defaultData);
    return defaultData;
  }
  return data;
}

function saveRoles(data) {
  writeJSON('roles.json', data);
}

function findRoleById(roleId) {
  const { roles } = getRoles();
  return roles.find(r => r.id === roleId) || null;
}

// --- Students ---
function getStudents() {
  return readJSON('students.json') || { students: [] };
}

function saveStudents(data) {
  writeJSON('students.json', data);
}

function getStudentsByClass(classId) {
  const { students } = getStudents();
  return students.filter(s => s.class_id === classId);
}

function findStudentById(id) {
  const { students } = getStudents();
  return students.find(s => s.id === id) || null;
}

// --- Classes ---
function getClasses() {
  return readJSON('classes.json') || { classes: [] };
}

function saveClasses(data) {
  writeJSON('classes.json', data);
}

function findClassById(id) {
  const { classes } = getClasses();
  return classes.find(c => c.id === id) || null;
}

// --- Kegiatan ---
function getKegiatan() {
  return readJSON('kegiatan.json') || { kegiatan: [] };
}

function saveKegiatan(data) {
  writeJSON('kegiatan.json', data);
}

// --- Settings ---
function getSettings() {
  return readJSON('settings.json') || {
    whatsapp_groups: {},
    ai_system_prompt: 'Kamu adalah asisten bot absensi sholat yang membantu dalam bahasa Indonesia. Jawab dengan singkat dan ramah.',
  };
}

function saveSettings(data) {
  writeJSON('settings.json', data);
}

module.exports = {
  readJSON, writeJSON,
  getUsers, saveUsers, findUserByUsername, findUserById,
  getRoles, saveRoles, findRoleById,
  getStudents, saveStudents, getStudentsByClass, findStudentById,
  getClasses, saveClasses, findClassById,
  getKegiatan, saveKegiatan,
  getSettings, saveSettings,
};
