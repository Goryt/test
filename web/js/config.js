// Supabase Configuration
// Replace these with your Supabase project credentials
const SUPABASE_URL = 'https://YOUR_SUPABASE_URL.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

// Prayer names in Indonesian
const PRAYERS = [
  { id: 'subuh', name: 'Subuh', icon: 'fa-sun', time: '04:30', color: 'indigo' },
  { id: 'dzuhur', name: 'Dzuhur', icon: 'fa-sun', time: '12:00', color: 'yellow' },
  { id: 'ashar', name: 'Ashar', icon: 'fa-cloud-sun', time: '15:15', color: 'orange' },
  { id: 'maghrib', name: 'Maghrib', icon: 'fa-moon', time: '18:00', color: 'red' },
  { id: 'isya', name: 'Isya', icon: 'fa-star', time: '19:15', color: 'purple' },
];

// Days in Indonesian
const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function formatDate(date) {
  const d = new Date(date);
  return `${DAYS_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateShort(date) {
  const d = new Date(date);
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()].substring(0, 3)}`;
}

function getToday() {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

function getStartOfWeek() {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  return monday.toISOString().split('T')[0];
}

function getStartOfMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}
