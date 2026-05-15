// API Configuration - Ganti dengan URL API bot Anda
const API_URL = localStorage.getItem('api_url') || 'http://localhost:3000/api';

// Helper functions
function setApiUrl(url) {
  localStorage.setItem('api_url', url);
  location.reload();
}

function getToken() {
  return localStorage.getItem('token');
}

function setToken(token) {
  localStorage.setItem('token', token);
}

function getUser() {
  const raw = localStorage.getItem('user');
  return raw ? JSON.parse(raw) : null;
}

function setUser(user) {
  localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

function hasPermission(permission) {
  const user = getUser();
  if (!user) return false;
  if (user.permissions?.includes('*')) return true;
  return user.permissions?.includes(permission) || false;
}

function hasFeature(feature) {
  const user = getUser();
  if (!user) return false;
  if (user.dashboard_features?.includes('*') || user.permissions?.includes('*')) return true;
  return user.dashboard_features?.includes(feature) || false;
}

// API helper
async function api(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json();

  if (res.status === 401) {
    clearAuth();
    window.location.href = 'index.html';
    throw new Error('Unauthorized');
  }

  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Date helpers
const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function formatDate(date) {
  const d = new Date(date);
  return `${DAYS_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function getToday() {
  return new Date().toISOString().split('T')[0];
}
