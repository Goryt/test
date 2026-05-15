// Main App Controller
let currentPage = 'home';

const MENU_ITEMS = [
  { id: 'home', icon: 'fa-home', label: 'Dashboard', feature: null },
  { id: 'absensi-jamaah', icon: 'fa-mosque', label: 'Absensi Jamaah', feature: 'attendance_jamaah' },
  { id: 'absensi-kegiatan', icon: 'fa-calendar-check', label: 'Absensi Kegiatan', feature: 'attendance_kegiatan' },
  { id: 'absensi-khataman', icon: 'fa-book-quran', label: 'Absensi Khataman', feature: 'attendance_khataman' },
  { id: 'reports', icon: 'fa-chart-bar', label: 'Laporan', feature: 'view_reports' },
  { type: 'divider', feature: 'manage_users' },
  { type: 'header', label: 'MANAJEMEN', feature: 'manage_users' },
  { id: 'manage-users', icon: 'fa-users-cog', label: 'Kelola User', feature: 'manage_users' },
  { id: 'manage-roles', icon: 'fa-user-shield', label: 'Kelola Role', feature: 'manage_roles' },
  { id: 'manage-students', icon: 'fa-user-graduate', label: 'Kelola Murid', feature: 'manage_students' },
  { id: 'manage-classes', icon: 'fa-school', label: 'Kelola Kelas', feature: 'manage_classes' },
  { id: 'manage-kegiatan', icon: 'fa-tasks', label: 'Kelola Kegiatan', feature: 'manage_kegiatan' },
  { type: 'divider', feature: 'settings' },
  { id: 'settings', icon: 'fa-cog', label: 'Pengaturan', feature: 'settings' },
];

async function initApp() {
  const user = getUser();
  if (!user) { window.location.href = 'index.html'; return; }

  // Refresh user info
  try {
    const me = await api('/auth/me');
    setUser(me);
  } catch (_) {}

  renderSidebar();
  document.getElementById('today-date').textContent = formatDate(new Date());
  document.getElementById('sidebar-name').textContent = user.name;
  document.getElementById('sidebar-role').textContent = user.roleName || user.role;

  navigateTo('home');
}

function renderSidebar() {
  const nav = document.getElementById('sidebar-nav');
  nav.innerHTML = MENU_ITEMS.map(item => {
    if (item.feature && !hasFeature(item.feature) && !hasPermission(item.feature)) return '';

    if (item.type === 'divider') return '<hr class="my-3 border-gray-100">';
    if (item.type === 'header') return `<p class="text-xs font-semibold text-gray-400 px-3 py-2 uppercase">${item.label}</p>`;

    return `
      <a href="#" onclick="navigateTo('${item.id}'); return false;" id="nav-${item.id}"
        class="sidebar-link flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-700 transition">
        <i class="fas ${item.icon} w-5 text-center text-gray-400"></i>
        <span>${item.label}</span>
      </a>
    `;
  }).join('');
}

function navigateTo(page) {
  currentPage = page;
  document.querySelectorAll('.sidebar-link').forEach(el => el.classList.remove('active'));
  const navEl = document.getElementById(`nav-${page}`);
  if (navEl) navEl.classList.add('active');

  const titles = {
    'home': 'Dashboard',
    'absensi-jamaah': 'Absensi Jamaah Dhuhur',
    'absensi-kegiatan': 'Absensi Kegiatan',
    'absensi-khataman': 'Absensi Khataman',
    'reports': 'Laporan',
    'manage-users': 'Kelola User',
    'manage-roles': 'Kelola Role',
    'manage-students': 'Kelola Murid',
    'manage-classes': 'Kelola Kelas',
    'manage-kegiatan': 'Kelola Kegiatan',
    'settings': 'Pengaturan',
  };
  document.getElementById('page-title').textContent = titles[page] || page;

  // Load page
  const loaders = {
    'home': loadHomePage,
    'absensi-jamaah': loadAbsensiJamaahPage,
    'absensi-kegiatan': loadAbsensiKegiatanPage,
    'absensi-khataman': loadAbsensiKhatamanPage,
    'reports': loadReportsPage,
    'manage-users': loadManageUsersPage,
    'manage-roles': loadManageRolesPage,
    'manage-students': loadManageStudentsPage,
    'manage-classes': loadManageClassesPage,
    'manage-kegiatan': loadManageKegiatanPage,
    'settings': loadSettingsPage,
  };

  const loader = loaders[page];
  if (loader) loader();
  else document.getElementById('main-content').innerHTML = '<p class="text-gray-400">Halaman tidak ditemukan</p>';

  // Close sidebar on mobile
  const sidebar = document.getElementById('sidebar');
  if (sidebar.classList.contains('translate-x-0') && window.innerWidth < 1024) {
    toggleSidebar();
  }
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  sidebar.classList.toggle('-translate-x-full');
  sidebar.classList.toggle('translate-x-0');
  overlay.classList.toggle('hidden');
}

function logout() {
  clearAuth();
  window.location.href = 'index.html';
}

function toast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm ${
    type === 'success' ? 'bg-green-500 text-white' :
    type === 'error' ? 'bg-red-500 text-white' :
    'bg-blue-500 text-white'
  }`;
  el.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i><span>${message}</span>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}
