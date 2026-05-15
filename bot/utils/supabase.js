const { createClient } = require('@supabase/supabase-js');
const config = require('../config');

let supabase = null;

function initSupabase() {
  supabase = createClient(config.SUPABASE_URL, config.SUPABASE_KEY);
}

function getSupabase() {
  if (!supabase) {
    throw new Error('Supabase belum diinisialisasi. Panggil initSupabase() terlebih dahulu.');
  }
  return supabase;
}

// Get user profile by phone number
async function getUserByPhone(phone) {
  // Normalize phone number
  const normalized = normalizePhone(phone);

  const { data, error } = await getSupabase()
    .from('profiles')
    .select('*')
    .eq('phone_number', normalized)
    .single();

  if (error) return null;
  return data;
}

// Get today's attendance for a user
async function getTodayAttendance(userId) {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await getSupabase()
    .from('attendance')
    .select('*')
    .eq('user_id', userId)
    .eq('date', today);

  if (error) return [];
  return data || [];
}

// Get weekly attendance for a user
async function getWeeklyAttendance(userId) {
  const today = new Date();
  const startOfWeek = new Date(today);
  const day = startOfWeek.getDay();
  startOfWeek.setDate(startOfWeek.getDate() - (day === 0 ? 6 : day - 1));

  const startDate = startOfWeek.toISOString().split('T')[0];
  const endDate = today.toISOString().split('T')[0];

  const { data, error } = await getSupabase()
    .from('attendance')
    .select('*')
    .eq('user_id', userId)
    .gte('date', startDate)
    .lte('date', endDate);

  if (error) return [];
  return data || [];
}

// Get all users with phone numbers (for reminders)
async function getAllUsersWithPhone() {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('*')
    .not('phone_number', 'is', null)
    .neq('phone_number', '');

  if (error) return [];
  return data || [];
}

// Normalize Indonesian phone number
function normalizePhone(phone) {
  let clean = phone.replace(/[^0-9]/g, '');

  // Remove WhatsApp suffixes
  if (clean.endsWith('@s.whatsapp.net')) {
    clean = clean.replace('@s.whatsapp.net', '');
  }

  // Convert 62xxx to 0xxx
  if (clean.startsWith('62')) {
    clean = '0' + clean.substring(2);
  }

  return clean;
}

// Convert phone to WhatsApp JID
function phoneToJid(phone) {
  let clean = phone.replace(/[^0-9]/g, '');

  // Convert 0xxx to 62xxx
  if (clean.startsWith('0')) {
    clean = '62' + clean.substring(1);
  }

  return clean + '@s.whatsapp.net';
}

module.exports = {
  initSupabase,
  getSupabase,
  getUserByPhone,
  getTodayAttendance,
  getWeeklyAttendance,
  getAllUsersWithPhone,
  normalizePhone,
  phoneToJid,
};
