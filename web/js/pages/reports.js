async function loadReportsPage() {
  const content = document.getElementById('main-content');
  content.innerHTML = `
    <div class="flex flex-wrap items-center gap-4 mb-6">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Kelas</label>
        <select id="report-class" onchange="loadReportData()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm">
          <option value="">Semua Kelas</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
        <input type="date" id="report-date" value="${getToday()}" onchange="loadReportData()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm">
      </div>
    </div>

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6" id="report-summary">
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <p class="text-sm text-gray-500 mb-1">Jamaah Dhuhur</p>
        <p class="text-2xl font-bold text-green-600" id="report-jamaah-count">-</p>
      </div>
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <p class="text-sm text-gray-500 mb-1">Khataman</p>
        <p class="text-2xl font-bold text-blue-600" id="report-khataman-count">-</p>
      </div>
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <p class="text-sm text-gray-500 mb-1">Kegiatan</p>
        <p class="text-2xl font-bold text-purple-600" id="report-kegiatan-count">-</p>
      </div>
    </div>

    <!-- Detail Tables -->
    <div class="space-y-6">
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h4 class="font-semibold text-gray-800 mb-4"><i class="fas fa-mosque text-green-500 mr-2"></i>Jamaah Dhuhur</h4>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead><tr class="text-left text-gray-500 border-b"><th class="pb-2">Murid</th><th class="pb-2">Kelas</th><th class="pb-2">Status</th></tr></thead>
            <tbody id="report-jamaah-table"><tr><td colspan="3" class="py-4 text-gray-400 text-center">-</td></tr></tbody>
          </table>
        </div>
      </div>

      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h4 class="font-semibold text-gray-800 mb-4"><i class="fas fa-book-quran text-blue-500 mr-2"></i>Khataman</h4>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead><tr class="text-left text-gray-500 border-b"><th class="pb-2">Murid</th><th class="pb-2">Kelas</th><th class="pb-2">Status</th><th class="pb-2">Alasan</th></tr></thead>
            <tbody id="report-khataman-table"><tr><td colspan="4" class="py-4 text-gray-400 text-center">-</td></tr></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  try {
    const classes = await api('/classes');
    const select = document.getElementById('report-class');
    classes.forEach(c => { select.innerHTML += `<option value="${c.id}">${c.name}</option>`; });
  } catch (_) {}

  loadReportData();
}

async function loadReportData() {
  const date = document.getElementById('report-date').value;
  const classId = document.getElementById('report-class').value;
  const classParam = classId ? `&class_id=${classId}` : '';

  try {
    const [summary, jamaah, khataman] = await Promise.all([
      api(`/attendance/report/summary?date=${date}${classParam}`),
      api(`/attendance/jamaah?date=${date}${classParam}`),
      api(`/attendance/khataman?date=${date}${classParam}`),
    ]);

    document.getElementById('report-jamaah-count').textContent = `${summary.jamaah.hadir} hadir`;
    document.getElementById('report-khataman-count').textContent = `${summary.khataman.hadir} hadir`;
    document.getElementById('report-kegiatan-count').textContent = `${summary.kegiatan.hadir} hadir`;

    document.getElementById('report-jamaah-table').innerHTML = jamaah.length
      ? jamaah.map(j => `
        <tr class="border-b border-gray-50">
          <td class="py-2 font-medium">${j.student_name}</td>
          <td class="py-2">${j.class_id}</td>
          <td class="py-2">${j.status === 'hadir'
            ? '<span class="text-green-600 font-medium">Hadir</span>'
            : '<span class="text-red-600 font-medium">Ghoib</span>'}</td>
        </tr>`).join('')
      : '<tr><td colspan="3" class="py-4 text-gray-400 text-center">Belum ada data</td></tr>';

    document.getElementById('report-khataman-table').innerHTML = khataman.length
      ? khataman.map(k => `
        <tr class="border-b border-gray-50">
          <td class="py-2 font-medium">${k.student_name}</td>
          <td class="py-2">${k.class_id}</td>
          <td class="py-2">${k.status === 'hadir'
            ? '<span class="text-green-600 font-medium">Hadir</span>'
            : k.status === 'izin'
            ? '<span class="text-yellow-600 font-medium">Izin</span>'
            : '<span class="text-red-600 font-medium">-</span>'}</td>
          <td class="py-2 text-gray-500">${k.alasan || '-'}</td>
        </tr>`).join('')
      : '<tr><td colspan="4" class="py-4 text-gray-400 text-center">Belum ada data</td></tr>';
  } catch (err) { toast(err.message, 'error'); }
}
