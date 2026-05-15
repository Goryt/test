async function loadHomePage() {
  const user = getUser();
  const content = document.getElementById('main-content');

  const hour = new Date().getHours();
  let greeting = 'Assalamu\'alaikum';
  if (hour < 10) greeting += ', Selamat Pagi';
  else if (hour < 15) greeting += ', Selamat Siang';
  else if (hour < 18) greeting += ', Selamat Sore';
  else greeting += ', Selamat Malam';

  content.innerHTML = `
    <div class="mb-8">
      <h3 class="text-2xl font-bold text-gray-800">${greeting}, ${user.name}!</h3>
      <p class="text-gray-500 mt-1">${formatDate(new Date())} &bull; Role: ${user.roleName || user.role}</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8" id="home-stats">
      <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 card-hover">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
            <i class="fas fa-mosque text-green-600 text-xl"></i>
          </div>
          <div>
            <p class="text-sm text-gray-500">Jamaah Hari Ini</p>
            <p class="text-2xl font-bold text-gray-800" id="stat-jamaah">-</p>
          </div>
        </div>
      </div>
      <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 card-hover">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
            <i class="fas fa-book-quran text-blue-600 text-xl"></i>
          </div>
          <div>
            <p class="text-sm text-gray-500">Khataman Hari Ini</p>
            <p class="text-2xl font-bold text-gray-800" id="stat-khataman">-</p>
          </div>
        </div>
      </div>
      <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 card-hover">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
            <i class="fas fa-calendar-check text-purple-600 text-xl"></i>
          </div>
          <div>
            <p class="text-sm text-gray-500">Kegiatan Hari Ini</p>
            <p class="text-2xl font-bold text-gray-800" id="stat-kegiatan">-</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h4 class="text-lg font-semibold text-gray-800 mb-4"><i class="fas fa-bolt text-amber-500 mr-2"></i>Aksi Cepat</h4>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3" id="quick-actions"></div>
    </div>
  `;

  // Load stats
  try {
    const stats = await api(`/attendance/report/summary?date=${getToday()}`);
    document.getElementById('stat-jamaah').textContent = `${stats.jamaah.hadir} hadir`;
    document.getElementById('stat-khataman').textContent = `${stats.khataman.hadir} hadir`;
    document.getElementById('stat-kegiatan').textContent = `${stats.kegiatan.hadir} hadir`;
  } catch (_) {}

  // Quick actions based on role
  const actions = [];
  if (hasFeature('attendance_jamaah')) actions.push({ icon: 'fa-mosque', label: 'Absensi Jamaah', page: 'absensi-jamaah', color: 'green' });
  if (hasFeature('attendance_kegiatan')) actions.push({ icon: 'fa-calendar-check', label: 'Absensi Kegiatan', page: 'absensi-kegiatan', color: 'blue' });
  if (hasFeature('attendance_khataman')) actions.push({ icon: 'fa-book-quran', label: 'Absensi Khataman', page: 'absensi-khataman', color: 'purple' });
  if (hasFeature('view_reports')) actions.push({ icon: 'fa-chart-bar', label: 'Lihat Laporan', page: 'reports', color: 'amber' });

  document.getElementById('quick-actions').innerHTML = actions.map(a => `
    <button onclick="navigateTo('${a.page}')" class="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:bg-gray-50 transition card-hover">
      <div class="w-10 h-10 rounded-lg bg-${a.color}-100 flex items-center justify-center">
        <i class="fas ${a.icon} text-${a.color}-600"></i>
      </div>
      <span class="text-xs font-medium text-gray-700 text-center">${a.label}</span>
    </button>
  `).join('') || '<p class="text-gray-400 text-sm col-span-4">Tidak ada aksi tersedia</p>';
}
