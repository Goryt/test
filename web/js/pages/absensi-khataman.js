async function loadAbsensiKhatamanPage() {
  const user = getUser();
  const content = document.getElementById('main-content');

  // If user is murid, show self-fill form
  if (user.role === 'murid' || user.student_id) {
    content.innerHTML = `
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 max-w-lg">
        <h3 class="text-lg font-semibold text-gray-800 mb-4">
          <i class="fas fa-book-quran text-primary mr-2"></i>Absensi Khataman
        </h3>
        <p class="text-sm text-gray-500 mb-6">Isi kehadiran khataman Anda hari ini</p>

        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
          <input type="date" id="khataman-date" value="${getToday()}" class="w-full px-4 py-2 border border-gray-200 rounded-xl text-sm">
        </div>

        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-3">Status Kehadiran</label>
          <div class="space-y-2">
            <label class="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:bg-green-50 cursor-pointer transition">
              <input type="radio" name="khataman-status" value="hadir" class="text-green-500 focus:ring-green-500" checked>
              <span class="text-sm font-medium">Hadir</span>
            </label>
            <label class="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:bg-yellow-50 cursor-pointer transition">
              <input type="radio" name="khataman-status" value="izin" class="text-yellow-500 focus:ring-yellow-500" onchange="document.getElementById('khataman-alasan-wrap').classList.remove('hidden')">
              <span class="text-sm font-medium">Izin</span>
            </label>
          </div>
        </div>

        <div id="khataman-alasan-wrap" class="mb-4 hidden">
          <label class="block text-sm font-medium text-gray-700 mb-1">Alasan Izin</label>
          <textarea id="khataman-alasan" rows="2" class="w-full px-4 py-2 border border-gray-200 rounded-xl text-sm" placeholder="Tulis alasan izin..."></textarea>
        </div>

        <button onclick="submitKhatamanSelf()" class="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-xl transition">
          <i class="fas fa-paper-plane mr-2"></i>Kirim Absensi
        </button>
      </div>
    `;

    // Listen for radio changes
    document.querySelectorAll('input[name="khataman-status"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        document.getElementById('khataman-alasan-wrap').classList.toggle('hidden', e.target.value !== 'izin');
      });
    });
    return;
  }

  // For absensi/dev role: view khataman per class
  content.innerHTML = `
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div class="flex flex-wrap items-center gap-4 mb-6">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Kelas</label>
          <select id="khataman-view-class" onchange="viewKhatamanClass()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm">
            <option value="">Pilih Kelas</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
          <input type="date" id="khataman-view-date" value="${getToday()}" onchange="viewKhatamanClass()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm">
        </div>
      </div>
      <div id="khataman-view-list">
        <p class="text-gray-400 text-sm">Pilih kelas untuk melihat data khataman</p>
      </div>
    </div>
  `;

  try {
    const classes = await api('/classes');
    const select = document.getElementById('khataman-view-class');
    classes.forEach(c => { select.innerHTML += `<option value="${c.id}">${c.name}</option>`; });
  } catch (err) { toast(err.message, 'error'); }
}

async function submitKhatamanSelf() {
  const date = document.getElementById('khataman-date').value;
  const status = document.querySelector('input[name="khataman-status"]:checked').value;
  const alasan = document.getElementById('khataman-alasan')?.value || '';

  try {
    await api('/attendance/khataman', {
      method: 'POST',
      body: JSON.stringify({ date, status, alasan }),
    });
    toast('Absensi khataman berhasil disimpan!');
  } catch (err) { toast(err.message, 'error'); }
}

async function viewKhatamanClass() {
  const classId = document.getElementById('khataman-view-class').value;
  const date = document.getElementById('khataman-view-date').value;
  const list = document.getElementById('khataman-view-list');

  if (!classId) { list.innerHTML = '<p class="text-gray-400 text-sm">Pilih kelas</p>'; return; }

  try {
    const [attendance, students] = await Promise.all([
      api(`/attendance/khataman?class_id=${classId}&date=${date}`),
      api(`/students?class_id=${classId}`),
    ]);

    const attendanceMap = {};
    attendance.forEach(a => { attendanceMap[a.student_id] = a; });

    list.innerHTML = `
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-gray-500 border-b">
              <th class="pb-2 font-medium">No</th>
              <th class="pb-2 font-medium">Nama</th>
              <th class="pb-2 font-medium text-center">Status</th>
              <th class="pb-2 font-medium">Alasan</th>
            </tr>
          </thead>
          <tbody>
            ${students.map((s, i) => {
              const a = attendanceMap[s.id];
              return `
                <tr class="border-b border-gray-50">
                  <td class="py-2">${i + 1}</td>
                  <td class="py-2 font-medium">${s.name}</td>
                  <td class="py-2 text-center">
                    ${a ? (a.status === 'hadir' ? '<span class="text-green-600 font-medium">Hadir</span>' :
                      a.status === 'izin' ? '<span class="text-yellow-600 font-medium">Izin</span>' :
                      '<span class="text-red-600 font-medium">-</span>') :
                      '<span class="text-gray-400">Belum mengisi</span>'}
                  </td>
                  <td class="py-2 text-gray-500">${a?.alasan || '-'}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
      <div class="mt-4 text-sm text-gray-500">
        Hadir: ${attendance.filter(a => a.status === 'hadir').length} &bull;
        Izin: ${attendance.filter(a => a.status === 'izin').length} &bull;
        Belum: ${students.length - attendance.length}
      </div>
    `;
  } catch (err) { toast(err.message, 'error'); }
}
